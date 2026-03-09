import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';

function App() {
  const [hasPermission, setHasPermission] = useState(false);
  const [lastMessage, setLastMessage] = useState('System Initializing...');
  const device = useCameraDevice('back');
  const ws = useRef<WebSocket | null>(null);
  const camera = useRef<Camera>(null);

  useEffect(() => {
    const init = async () => {
      // Android'de bazen activity hazır olmadan izin istenirse NO_ACTIVITY hatası verir.
      // Kısa bir gecikme ekleyerek activity'nin tam oturmasını bekliyoruz.
      setTimeout(async () => {
        try {
          const status = await Camera.requestCameraPermission();
          setHasPermission(status === 'granted');
        } catch (e) {
          console.log('Permission Error:', e);
        }
      }, 1000);

      // WebSocket Connection
      // Emülatör için en garantisi 10.0.2.2'dir. 
      // Eğer gerçek cihaz kullanıyorsan bilgisayarının yerel IP'sini yazmalısın.
      ws.current = new WebSocket('ws://192.168.7.173:8080'); // Bilgisayarın yerel IP adresi
      ws.current.onopen = () => {
        console.log('Connected to backend');
        setLastMessage('Connection Established. Monitoring...');
      };
      ws.current.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.type === 'response') {
          setLastMessage(data.text);
        }
      };
      ws.current.onerror = (e: any) => {
        console.log('WS Error details:', e.message || e);
        setLastMessage('Connection Error! (Is server running?)');
      };
    };

    init();

    return () => {
      ws.current?.close();
    };
  }, []);

  const reconnect = () => {
    setLastMessage('Reconnecting...');
    // useEffect içindeki bağımlılığı tetiklemek yerine doğrudan init mantığını buraya da alabilirsiniz
    // Ama şimdilik uygulamayı kapatıp açmak en temizi.
  };

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    let interval: any;
    if (hasPermission && ws.current?.readyState === WebSocket.OPEN) {
      interval = setInterval(async () => {
        if (isAnalyzing) return; // Zaten bir analiz sürüyorsa yeni fotoğraf çekme

        try {
          if (camera.current) {
            setIsAnalyzing(true);
            const photo = await camera.current.takePhoto({
              flash: 'off',
              enableShutterSound: false,
            });

            const base64Data = await RNFS.readFile(photo.path, 'base64');

            if (ws.current?.readyState === WebSocket.OPEN) {
              ws.current.send(JSON.stringify({
                type: 'stream',
                image: base64Data
              }));
              console.log('Snapshot sent to Gemini');
            }
            // Analiz bittiğinde (onmessage ile setLastMessage olduğunda) isAnalyzing'i kapatacağız.
            // Ama emniyet için burada bir timeout ile de kapatabiliriz.
            setTimeout(() => setIsAnalyzing(false), 5000);
          }
        } catch (e) {
          console.error('Capture/Send Error:', e);
          setIsAnalyzing(false);
        }
      }, 10000); // 10 saniyede bir analiz (Kota dostu)
    }
    return () => clearInterval(interval);
  }, [hasPermission, isAnalyzing]);

  if (device == null) return <View style={styles.container}><Text style={styles.title}>Camera Not Found</Text></View>;

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <Camera
          ref={camera}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
          photo={true}
        />

        <View style={styles.overlay}>
          <View style={styles.header}>
            <Text style={styles.title}>Gemini Omni-Guardian</Text>
            <View style={styles.statusIndicator} />
          </View>

          {lastMessage.includes('Error') && (
            <TouchableOpacity style={styles.reconnectButton} onPress={() => Alert.alert('İpucu', 'Uygulamayı kapatıp açmak veya backend terminalini kontrol etmek gerekebilir.')}>
              <Text style={styles.reconnectText}>Check Connection</Text>
            </TouchableOpacity>
          )}

          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{lastMessage}</Text>
          </View>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  overlay: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  header: {
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 20,
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00FF00',
    marginLeft: 10,
    shadowColor: '#00FF00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
  reconnectButton: {
    backgroundColor: 'rgba(255,0,0,0.4)',
    padding: 10,
    borderRadius: 10,
    alignSelf: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'red',
  },
  reconnectText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  messageBox: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  messageText: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 24,
  }
});

export default App;
