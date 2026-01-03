"use client";

import React, { useEffect, useState, useRef } from "react";
import { setOptions } from "@googlemaps/js-api-loader"; // Only need setOptions here
import io from "socket.io-client";
import { MapPin, Navigation, Star, Clock } from "lucide-react";

interface Garage {
  id: string;
  name: string;
  garageLat: number;
  garageLng: number;
  distance: number;
  address: string;
  profileImage: string | null;
  averageRating: number;
  totalReviews: number;
  services: { id: string; name: string; icon: string }[];
  isOpenNow: boolean;
}

interface NearbyGaragesResponse {
  success: boolean;
  garages: Garage[];
  count: number;
  userLocation: { lat: number; lng: number };
  radius: number;
  timestamp: string;
}

const SOCKET_URL = "http://localhost:5050/garage-location";
const GOOGLE_MAPS_API_KEY = " AIzaSyAhTAUyy86GO2R6TXmOx7Zig0iomKxRC_Q";

export default function NearbyGaragesMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const socketRef = useRef<any>(null);

  const [garages, setGarages] = useState<Garage[]>([]);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize Google Maps with new functional API
  useEffect(() => {
    const initMap = async () => {
      try {
        setOptions({
          apiKey: GOOGLE_MAPS_API_KEY,
          version: "weekly",
          libraries: ["places", "marker"],
        });

        // Dynamically import the maps library
        const { Map } = await google.maps.importLibrary("maps");

        if (!mapRef.current) return;

        // Create the map
        mapInstance.current = new Map(mapRef.current, {
          center: { lat: 25.2048, lng: 55.2708 },
          zoom: 100,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        // Watch user location
        if (navigator.geolocation) {
          navigator.geolocation.watchPosition(
            (position) => {
              const pos = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              };

              setUserLocation(pos);
              setLoading(false);

              mapInstance.current?.setCenter(pos);

              // Blue dot for user location
              new google.maps.Marker({
                position: pos,
                map: mapInstance.current,
                icon: {
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: 12,
                  fillColor: "#4285F4",
                  fillOpacity: 1,
                  strokeColor: "#ffffff",
                  strokeWeight: 4,
                },
                title: "You are here",
                zIndex: 1000,
              });
            },
            () => {
              setError(
                "Location access denied. Please enable location permissions."
              );
              setLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
          );
        } else {
          setError("Geolocation not supported by your browser.");
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to load Google Maps:", err);
        setError("Map failed to load. Check API key and internet connection.");
        setLoading(false);
      }
    };

    initMap();

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Socket.IO real-time updates
  useEffect(() => {
    if (!userLocation) return;

    socketRef.current = io(SOCKET_URL, {
      transports: ["websocket"],
      reconnection: true,
    });

    socketRef.current.on("connect", () => {
      console.log("✅ Connected to garage service");
    });

    socketRef.current.on("connect_error", (err: any) => {
      console.error("❌ Socket error:", err.message);
    });

    socketRef.current.on("nearbyGarages", (data: NearbyGaragesResponse) => {
      console.log("📍 Garages received:", data);
    });

    socketRef.current.emit("updateLocation", {
      userLat: userLocation.lat,
      userLng: userLocation.lng,
      radius: 156,
    });

    return () => socketRef.current.disconnect();
  }, [userLocation]);

  // Debounced location updates
  useEffect(() => {
    if (!socketRef.current || !userLocation) return;

    const timer = setTimeout(() => {
      socketRef.current.emit("updateLocation", {
        userLat: userLocation.lat,
        userLng: userLocation.lng,
        radius: 15,
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [userLocation]);

  // UI remains the same (Tailwind only)
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <header className="bg-white shadow-lg px-6 py-4 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-3">
            <MapPin className="w-8 h-8 text-blue-600" />
            Nearby Garages (Live Tracking)
          </h1>
          <div className="flex items-center gap-4">
            {userLocation && (
              <span className="flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium">
                <Navigation className="w-5 h-5" />
                Live Location Active
              </span>
            )}
            <span className="bg-green-100 text-green-800 px-4 py-2 rounded-full font-semibold">
              {garages.length} Garages Nearby
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 relative">
        <div ref={mapRef} className="absolute inset-0" />

        <div className="absolute top-4 right-4 w-96 max-h-[92vh] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col z-20">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-5">
            <h2 className="text-xl font-bold">Nearby Garages</h2>
            {loading && (
              <p className="text-sm mt-2 opacity-90">
                Getting your location...
              </p>
            )}
            {error && <p className="text-sm mt-2 text-red-200">{error}</p>}
          </div>

          <div className="overflow-y-auto flex-1 p-4 space-y-4">
            {garages.length === 0 && !loading && (
              <p className="text-center text-gray-500 py-10">
                No garages found within 15km
              </p>
            )}

            {garages.map((garage) => (
              <div
                key={garage.id}
                className="bg-white border border-gray-200 rounded-lg shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer"
                onClick={() => {
                  mapInstance.current?.panTo({
                    lat: garage.garageLat,
                    lng: garage.garageLng,
                  });
                  mapInstance.current?.setZoom(17);
                }}
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-lg text-gray-800 line-clamp-1">
                      {garage.name}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        garage.isOpenNow
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {garage.isOpenNow ? (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Open
                        </span>
                      ) : (
                        "Closed"
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {garage.address}
                  </p>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-500 fill-current" />
                      <span className="font-bold text-gray-800">
                        {garage.averageRating}
                      </span>
                      <span className="text-sm text-gray-500">
                        ({garage.totalReviews})
                      </span>
                    </div>
                    <span className="text-blue-600 font-semibold">
                      {garage.distance.toFixed(1)} km
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {garage.services.slice(0, 5).map((service) => (
                      <span
                        key={service.id}
                        className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full"
                      >
                        {service.name}
                      </span>
                    ))}
                    {garage.services.length > 5 && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
                        +{garage.services.length - 5} more
                      </span>
                    )}
                  </div>

                  <button className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition">
                    View on Map
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
