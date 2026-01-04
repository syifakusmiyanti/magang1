import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, AlertTriangle, School, Building2, Users, Radio, Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Sample data for DIY
const ewsPoints = [
  { id: 1, name: 'EWS Merapi - Kaliadem', lat: -7.583, lng: 110.446, type: 'volcano', status: 'active' },
  { id: 2, name: 'EWS Banjir - Sungai Code', lat: -7.797, lng: 110.366, type: 'flood', status: 'active' },
  { id: 3, name: 'EWS Longsor - Kulon Progo', lat: -7.750, lng: 110.150, type: 'landslide', status: 'warning' },
  { id: 4, name: 'EWS Gempa - Bantul', lat: -7.889, lng: 110.333, type: 'earthquake', status: 'active' },
  { id: 5, name: 'EWS Tsunami - Gunung Kidul', lat: -8.150, lng: 110.600, type: 'tsunami', status: 'active' },
];

const sekolahTangguh = [
  { id: 1, name: 'SDN 1 Merapi', lat: -7.600, lng: 110.430, level: 'Utama' },
  { id: 2, name: 'SMPN 2 Sleman', lat: -7.716, lng: 110.355, level: 'Madya' },
  { id: 3, name: 'SMAN 1 Bantul', lat: -7.880, lng: 110.320, level: 'Utama' },
  { id: 4, name: 'SDN Gunungkidul 5', lat: -7.950, lng: 110.600, level: 'Pratama' },
];

const kecamatanTangguh = [
  { id: 1, name: 'Kec. Cangkringan', lat: -7.620, lng: 110.440, level: 'Tangguh' },
  { id: 2, name: 'Kec. Pakem', lat: -7.650, lng: 110.420, level: 'Tangguh' },
  { id: 3, name: 'Kec. Imogiri', lat: -7.920, lng: 110.380, level: 'Berkembang' },
  { id: 4, name: 'Kec. Pundong', lat: -7.940, lng: 110.350, level: 'Tangguh' },
];

const pentahelix = [
  { id: 1, name: 'Relawan Merapi', lat: -7.590, lng: 110.450, type: 'community', members: 150 },
  { id: 2, name: 'Tim SAR DIY', lat: -7.780, lng: 110.360, type: 'government', members: 80 },
  { id: 3, name: 'BPBD DIY', lat: -7.795, lng: 110.365, type: 'government', members: 200 },
  { id: 4, name: 'PMI Yogyakarta', lat: -7.790, lng: 110.370, type: 'ngo', members: 300 },
];

interface LayerConfig {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  active: boolean;
}

const DisasterMap = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const layersRef = useRef<{ [key: string]: L.LayerGroup }>({});
  const [showLegend, setShowLegend] = useState(true);
  const [selectedEWS, setSelectedEWS] = useState<typeof ewsPoints[0] | null>(null);
  
  const [layers, setLayers] = useState<LayerConfig[]>([
    { id: 'ews', name: 'Early Warning System', icon: <Radio className="w-4 h-4" />, color: '#ef4444', active: true },
    { id: 'sekolah', name: 'Sekolah Tangguh', icon: <School className="w-4 h-4" />, color: '#22c55e', active: true },
    { id: 'kecamatan', name: 'Kecamatan Tangguh', icon: <Building2 className="w-4 h-4" />, color: '#3b82f6', active: false },
    { id: 'pentahelix', name: 'Pentahelix', icon: <Users className="w-4 h-4" />, color: '#a855f7', active: false },
  ]);

  const createPulsingIcon = (color: string, status: string) => {
    const pulseClass = status === 'warning' ? 'animate-pulse' : '';
    return L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div class="relative">
          <div class="absolute -inset-4 rounded-full bg-[${color}]/30 animate-ripple"></div>
          <div class="absolute -inset-2 rounded-full bg-[${color}]/50 animate-ripple" style="animation-delay: 0.5s"></div>
          <div class="w-4 h-4 rounded-full bg-[${color}] border-2 border-white shadow-lg ${pulseClass}" style="background-color: ${color}"></div>
        </div>
      `,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  };

  const createMarkerIcon = (color: string) => {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div class="w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style="background-color: ${color}">
          <div class="w-2 h-2 rounded-full bg-white"></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  };

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Initialize map centered on DIY
    const map = L.map(mapRef.current, {
      center: [-7.797, 110.370],
      zoom: 10,
      zoomControl: false,
    });

    // Add dark tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
    }).addTo(map);

    // Add zoom control to bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Create layer groups
    layersRef.current = {
      ews: L.layerGroup(),
      sekolah: L.layerGroup(),
      kecamatan: L.layerGroup(),
      pentahelix: L.layerGroup(),
    };

    // Add EWS markers with pulsing effect
    ewsPoints.forEach((point) => {
      const color = point.status === 'warning' ? '#eab308' : '#ef4444';
      const marker = L.marker([point.lat, point.lng], {
        icon: createPulsingIcon(color, point.status),
      });
      
      // Add animated circle for radar effect
      const circle = L.circle([point.lat, point.lng], {
        radius: 2000,
        color: color,
        fillColor: color,
        fillOpacity: 0.1,
        weight: 1,
        className: 'animate-pulse',
      });

      marker.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold text-primary">${point.name}</h3>
          <p class="text-sm">Tipe: ${point.type}</p>
          <p class="text-sm">Status: <span class="${point.status === 'warning' ? 'text-yellow-500' : 'text-green-500'}">${point.status}</span></p>
        </div>
      `);

      marker.addTo(layersRef.current.ews);
      circle.addTo(layersRef.current.ews);
    });

    // Add Sekolah Tangguh markers
    sekolahTangguh.forEach((school) => {
      const marker = L.marker([school.lat, school.lng], {
        icon: createMarkerIcon('#22c55e'),
      });
      marker.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold text-green-500">${school.name}</h3>
          <p class="text-sm">Level: ${school.level}</p>
        </div>
      `);
      marker.addTo(layersRef.current.sekolah);
    });

    // Add Kecamatan Tangguh markers
    kecamatanTangguh.forEach((kec) => {
      const marker = L.marker([kec.lat, kec.lng], {
        icon: createMarkerIcon('#3b82f6'),
      });
      marker.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold text-blue-500">${kec.name}</h3>
          <p class="text-sm">Status: ${kec.level}</p>
        </div>
      `);
      marker.addTo(layersRef.current.kecamatan);
    });

    // Add Pentahelix markers
    pentahelix.forEach((org) => {
      const marker = L.marker([org.lat, org.lng], {
        icon: createMarkerIcon('#a855f7'),
      });
      marker.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold text-purple-500">${org.name}</h3>
          <p class="text-sm">Tipe: ${org.type}</p>
          <p class="text-sm">Anggota: ${org.members}</p>
        </div>
      `);
      marker.addTo(layersRef.current.pentahelix);
    });

    // Add active layers to map
    layers.forEach((layer) => {
      if (layer.active && layersRef.current[layer.id]) {
        layersRef.current[layer.id].addTo(map);
      }
    });

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Handle layer toggle
  useEffect(() => {
    if (!mapInstance.current) return;

    layers.forEach((layer) => {
      if (layersRef.current[layer.id]) {
        if (layer.active) {
          layersRef.current[layer.id].addTo(mapInstance.current!);
        } else {
          layersRef.current[layer.id].remove();
        }
      }
    });
  }, [layers]);

  const toggleLayer = (id: string) => {
    setLayers(prev => prev.map(layer => 
      layer.id === id ? { ...layer, active: !layer.active } : layer
    ));
  };

  const handleDownload = (format: 'shp' | 'kml') => {
    // Simulate download
    const link = document.createElement('a');
    link.href = '#';
    link.download = `data_bencana_diy.${format}`;
    alert(`Mengunduh data dalam format ${format.toUpperCase()}...`);
  };

  return (
    <div className="relative w-full h-full">
      {/* Map Container */}
      <div ref={mapRef} className="absolute inset-0 z-0" />

      {/* Floating Layer Control */}
      <motion.div 
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="absolute top-4 left-4 z-10"
      >
        <div className="glass-card p-4 space-y-3 min-w-[220px]">
          <div className="flex items-center gap-2 text-primary font-display text-lg">
            <Layers className="w-5 h-5" />
            LAYER KONTROL
          </div>
          <div className="space-y-2">
            {layers.map((layer) => (
              <button
                key={layer.id}
                onClick={() => toggleLayer(layer.id)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg transition-all ${
                  layer.active 
                    ? 'bg-primary/20 border border-primary/50' 
                    : 'bg-secondary/50 hover:bg-secondary'
                }`}
              >
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: layer.color }}
                />
                <span className="text-sm flex-1 text-left">{layer.name}</span>
                {layer.icon}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* EWS Status Panel */}
      <motion.div 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="absolute top-4 right-4 z-10"
      >
        <div className="glass-card p-4 min-w-[280px]">
          <div className="flex items-center gap-2 text-primary font-display text-lg mb-3">
            <AlertTriangle className="w-5 h-5" />
            STATUS EARLY WARNING
          </div>
          <div className="space-y-2">
            {ewsPoints.slice(0, 3).map((ews) => (
              <div 
                key={ews.id}
                className="flex items-center gap-3 p-2 rounded-lg bg-secondary/50"
              >
                <div className="relative">
                  <div className={`w-3 h-3 rounded-full ${ews.status === 'warning' ? 'bg-warning animate-pulse' : 'bg-success'}`} />
                  {ews.status === 'warning' && (
                    <div className="absolute inset-0 w-3 h-3 rounded-full bg-warning animate-ping" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{ews.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{ews.type}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  ews.status === 'warning' ? 'bg-warning/20 text-warning' : 'bg-success/20 text-success'
                }`}>
                  {ews.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Download Panel */}
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="absolute bottom-4 left-4 z-10"
      >
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 text-primary font-display text-lg mb-3">
            <Download className="w-5 h-5" />
            UNDUH DATA
          </div>
          <div className="flex gap-2">
            <Button variant="glass" size="sm" onClick={() => handleDownload('shp')}>
              SHP
            </Button>
            <Button variant="glass" size="sm" onClick={() => handleDownload('kml')}>
              KML
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Legend */}
      <AnimatePresence>
        {showLegend && (
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            className="absolute bottom-4 right-4 z-10"
          >
            <div className="glass-card p-4 min-w-[200px]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-primary font-display">LEGENDA</span>
                <button onClick={() => setShowLegend(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-danger animate-pulse" />
                  <span>EWS Aktif</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-warning animate-pulse" />
                  <span>EWS Peringatan</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-success" />
                  <span>Sekolah Tangguh</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span>Kecamatan Tangguh</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500" />
                  <span>Pentahelix</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showLegend && (
        <button 
          onClick={() => setShowLegend(true)}
          className="absolute bottom-4 right-4 z-10 glass-card p-3 hover:bg-primary/20 transition-colors"
        >
          <Layers className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};

export default DisasterMap;
