import React, { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { WebView } from 'react-native-webview';

export interface CrewMapMember {
  userId: string;
  latitude: number;
  longitude: number;
  fullName?: string;
  updatedAt?: string;
  status?: 'live' | 'offline';
}

interface MapScreenProps {
  latitude: number;
  longitude: number;
  otherMembers?: CrewMapMember[];
}

export default function MapScreen({
  latitude,
  longitude,
  otherMembers = [],
}: MapScreenProps) {
  const webViewRef = useRef<WebView<{}>>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">

      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />

      <style>
        html, body, #map {
          height: 100%;
          width: 100%;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }

        #map {
          background: #e5e7eb;
        }

        .crew-marker-wrap,
        .member-marker-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 160px;
          pointer-events: none;
        }

        .marker-name {
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          padding: 5px 10px;
          border-radius: 7px;
          font-family: Arial, sans-serif;
          font-size: 12px;
          font-weight: 700;
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
          margin-bottom: 4px;
        }

        .my-marker-name {
          background: #A3F477;
          color: #08130F;
        }

        .member-marker-name {
          background: #102019;
          color: #FFFFFF;
          border: 1px solid #55B8FF;
        }

        .marker-freshness {
          font-family: Arial, sans-serif;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.3px;
          margin-bottom: 5px;
          padding: 3px 7px;
          border-radius: 5px;
          background: #173324;
          color: #A3F477;
        }

        .marker-freshness.stale {
          background: #4A3517;
          color: #F5C46B;
        }

        .crew-marker {
          background: #A3F477;
          border: 3px solid #08130F;
          border-radius: 50%;
          width: 18px;
          height: 18px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.5);
        }

        .member-marker {
          background: #55B8FF;
          border: 3px solid #FFFFFF;
          border-radius: 50%;
          width: 17px;
          height: 17px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.5);
        }

        .member-marker.offline {
          background: #89918D;
          border-color: #D1D5D2;
        }
      </style>
    </head>

    <body>
      <div id="map"></div>

      <script>
        window.onerror = function(message, source, line) {
          window.ReactNativeWebView.postMessage(
            'MAP_JS_ERROR: ' + message + ' at line ' + line
          );
        };
      </script>

      <script
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
        onerror="window.ReactNativeWebView.postMessage('LEAFLET_LOAD_ERROR')"
      ></script>

      <script>
        try {
          if (typeof L === 'undefined') {
            throw new Error('Leaflet library is unavailable');
          }

          const initialLocation = [${latitude}, ${longitude}];

          const map = L.map('map').setView(initialLocation, 16);

          L.tileLayer(
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
              attribution: '&copy; OpenStreetMap contributors',
              maxZoom: 19
            }
          ).addTo(map);

          function escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, character => {
              const entities = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
              };

              return entities[character];
            });
          }

          function getFreshness(updatedAt) {
            if (!updatedAt) {
              return {
                label: 'UPDATE TIME UNKNOWN',
                stale: true
              };
            }

            const timestamp = Date.parse(updatedAt);

            if (!Number.isFinite(timestamp)) {
              return {
                label: 'UPDATE TIME UNKNOWN',
                stale: true
              };
            }

            const seconds = Math.max(
              0,
              Math.floor((Date.now() - timestamp) / 1000)
            );

            if (seconds < 10) {
              return {
                label: 'UPDATED JUST NOW',
                stale: false
              };
            }

            if (seconds < 60) {
              return {
                label: 'UPDATED ' + seconds + 's AGO',
                stale: false
              };
            }

            const minutes = Math.floor(seconds / 60);

            if (minutes < 2) {
              return {
                label: 'UPDATED 1 MIN AGO',
                stale: false
              };
            }

            return {
              label: 'LOCATION AGING · ' + minutes + ' MIN AGO',
              stale: true
            };
          }

          // Your own location marker.
          const myIcon = L.divIcon({
            className: '',
            html:
              '<div class="crew-marker-wrap">' +
                '<div class="marker-name my-marker-name">You</div>' +
                '<div class="crew-marker"></div>' +
              '</div>',
            iconSize: [160, 48],
            iconAnchor: [80, 48]
          });

          const myMarker = L.marker(initialLocation, {
            icon: myIcon,
            zIndexOffset: 1000
          }).addTo(map);

          myMarker.bindPopup('Your current location');

          // Other crew members' markers.
          const memberMarkers = {};
          const latestMembers = {};

          function createMemberIcon(member) {
            const name = escapeHTML(
              member.fullName || 'Crew member'
            );

            const freshness = getFreshness(member.updatedAt);

            const isOffline = member.status === 'offline';

            const freshnessLabel = isOffline
              ? 'OFFLINE · ' + freshness.label.replace('LOCATION AGING · ', 'LAST SEEN ')
              : freshness.label;

            const freshnessClass = isOffline || freshness.stale
              ? 'marker-freshness stale'
              : 'marker-freshness';

            return L.divIcon({
              className: '',
              html:
                '<div class="member-marker-wrap">' +
                  '<div class="marker-name member-marker-name">' +
                    name +
                  '</div>' +
                  '<div class="' + freshnessClass + '">' +
                    escapeHTML(freshnessLabel) +
                  '</div>' +
                  '<div class="member-marker' +
                    (isOffline ? ' offline' : '') +
                    '"></div>' +
                '</div>',
              iconSize: [160, 65],
              iconAnchor: [80, 65]
            });
          }

          // Update the appearance of existing markers.
          function refreshMemberMarkers() {
            Object.keys(latestMembers).forEach(id => {
              const member = latestMembers[id];
              const marker = memberMarkers[id];

              if (marker) {
                marker.setIcon(createMemberIcon(member));
              }
            });
          }

          window.setCrewLocations = function(myLocation, members) {
            myMarker.setLatLng([
              myLocation.latitude,
              myLocation.longitude
            ]);

            const activeIds = [];

            members.forEach(member => {
              if (
                !member.userId ||
                !Number.isFinite(member.latitude) ||
                !Number.isFinite(member.longitude)
              ) {
                return;
              }

              const id = member.userId;
              activeIds.push(id);

              const position = [
                member.latitude,
                member.longitude
              ];

              latestMembers[id] = {
                userId: id,
                fullName: member.fullName || 'Crew member',
                latitude: member.latitude,
                longitude: member.longitude,
                updatedAt: member.updatedAt,
                status: member.status || 'live'
              };

              if (memberMarkers[id]) {
                memberMarkers[id].setLatLng(position);
                memberMarkers[id].setIcon(
                  createMemberIcon(latestMembers[id])
                );
              } else {
                memberMarkers[id] = L.marker(position, {
                  icon: createMemberIcon(latestMembers[id])
                }).addTo(map);

                memberMarkers[id].on('click', () => {
                  map.flyTo(
                    memberMarkers[id].getLatLng(),
                    17,
                    { duration: 0.8 }
                  );
                });
              }

              memberMarkers[id].bindPopup(
                escapeHTML(member.fullName || 'Crew member')
              );
            });

            // Remove markers for inactive members.
            Object.keys(memberMarkers).forEach(id => {
              if (!activeIds.includes(id)) {
                map.removeLayer(memberMarkers[id]);
                delete memberMarkers[id];
                delete latestMembers[id];
              }
            });
          };

          // Focus the map on a selected crew member.
          window.focusMember = function(userId) {
            const marker = memberMarkers[userId];

            if (!marker) {
              window.ReactNativeWebView.postMessage(
                'MEMBER_MARKER_NOT_FOUND'
              );
              return;
            }

            map.flyTo(
              marker.getLatLng(),
              17,
              { duration: 0.8 }
            );

            marker.openPopup();
          };

          window.centreMap = function() {
            map.flyTo(
              myMarker.getLatLng(),
              16,
              { duration: 0.8 }
            );
          };

          setInterval(refreshMemberMarkers, 15000);

          setTimeout(() => {
            map.invalidateSize();
          }, 300);

          window.ReactNativeWebView.postMessage('MAP_READY');

        } catch (error) {
          window.ReactNativeWebView.postMessage(
            'MAP_INIT_ERROR: ' + error.message
          );
        }
      </script>
    </body>
    </html>
  `;

  const updateMap = () => {
    if (!mapReady) {
      return;
    }

    const myLocation = {
      latitude,
      longitude,
    };

    const members = otherMembers.map(member => ({
      userId: member.userId,
      latitude: member.latitude,
      longitude: member.longitude,
      fullName: member.fullName || 'Crew member',
      updatedAt: member.updatedAt,
      status: member.status || 'live',
    }));

    const script = `
      if (window.setCrewLocations) {
        window.setCrewLocations(
          ${JSON.stringify(myLocation)},
          ${JSON.stringify(members)}
        );
      }
      true;
    `;

    webViewRef.current?.injectJavaScript(script);
  };

  useEffect(() => {
    updateMap();
  }, [latitude, longitude, otherMembers, mapReady]);

  // Focus on a selected crew member.
  const focusMember = (userId: string) => {
    setSelectedMemberId(userId);

    const script = `
      if (window.focusMember) {
        window.focusMember(${JSON.stringify(userId)});
      }
      true;
    `;

    webViewRef.current?.injectJavaScript(script);
  };

  const centreMap = () => {
    setSelectedMemberId(null);

    webViewRef.current?.injectJavaScript('window.centreMap(); true;');
  };

  return (
    <View style={styles.container}>
      <WebView<{}>
        ref={webViewRef}
        style={styles.webView}
        source={{ html: mapHTML }}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        mixedContentMode="always"
        onLoadStart={() => {
          setMapReady(false);
          setMapError('');
        }}
        onError={event => {
          console.log('[MAP] WebView error:', event.nativeEvent);
          setMapError('Unable to load the map page.');
        }}
        onHttpError={event => {
          console.log('[MAP] HTTP error:', event.nativeEvent);
        }}
        onMessage={event => {
          const message = event.nativeEvent.data;

          console.log('[MAP WEBVIEW]', message);

          if (message === 'MAP_READY') {
            setMapReady(true);
            setMapError('');
          } else if (message === 'MEMBER_MARKER_NOT_FOUND') {
            console.log('Selected member marker is not available yet.');
          } else if (message !== 'LEAFLET_LOAD_ERROR') {
            setMapError(message);
          } else {
            setMapError('Leaflet library could not be downloaded.');
          }
        }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#A3F477" />
            <Text style={styles.loadingText}>Loading map...</Text>
          </View>
        )}
      />

      {/* CREW MEMBER SELECTOR */}
      {otherMembers.length > 0 && (
        <View style={styles.memberSelector}>
          <Text style={styles.selectorTitle}>YOUR CREW</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.memberList}
          >
            {otherMembers.map(member => {
              const isSelected = selectedMemberId === member.userId;

              return (
                <TouchableOpacity
                  key={member.userId}
                  style={[
                    styles.memberChip,
                    isSelected && styles.selectedMemberChip,
                  ]}
                  onPress={() => focusMember(member.userId)}
                  activeOpacity={0.8}
                >
                  <View style={styles.memberChipDot} />

                  <Text
                    numberOfLines={1}
                    style={[
                      styles.memberChipText,
                      isSelected && styles.selectedMemberChipText,
                    ]}
                  >
                    {member.fullName || 'Crew member'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {mapError !== '' && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorText}>{mapError}</Text>
        </View>
      )}

      <TouchableOpacity style={styles.centreButton} onPress={centreMap}>
        <Text style={styles.centreButtonText}>◎ Centre on me</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08130F',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#08130F',
  },
  loadingText: {
    color: '#A3F477',
    marginTop: 12,
  },
  memberSelector: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(8, 19, 15, 0.94)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#294333',
  },
  selectorTitle: {
    color: '#91A397',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 9,
  },
  memberList: {
    gap: 8,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#172B20',
    borderWidth: 1,
    borderColor: '#294333',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
    maxWidth: 175,
  },
  selectedMemberChip: {
    backgroundColor: '#A3F477',
    borderColor: '#A3F477',
  },
  memberChipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#55B8FF',
    marginRight: 7,
  },
  memberChipText: {
    color: '#F3F7F3',
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  selectedMemberChipText: {
    color: '#08130F',
  },
  errorOverlay: {
    position: 'absolute',
    top: 100,
    left: 15,
    right: 15,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
  },
  centreButton: {
    position: 'absolute',
    bottom: 25,
    right: 20,
    backgroundColor: '#A3F477',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    elevation: 5,
  },
  centreButtonText: {
    color: '#08130F',
    fontWeight: '800',
  },
});
