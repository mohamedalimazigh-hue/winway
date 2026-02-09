import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Text, Dimensions, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

interface QRScannerModalProps {
    visible: boolean;
    onClose: () => void;
    onScan: (data: string) => void;
    loading?: boolean;
}

export function QRScannerModal({ visible, onClose, onScan, loading }: QRScannerModalProps) {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);

    useEffect(() => {
        if (visible) {
            setScanned(false);
            if (!permission?.granted) {
                requestPermission();
            }
        }
    }, [visible]);

    const handleBarcodeScanned = ({ data }: { data: string }) => {
        if (scanned || loading) return;
        setScanned(true);
        onScan(data);
    };

    if (!visible) return null;

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <Modal visible={visible} animationType="slide" transparent>
                <View style={styles.container}>
                    <View style={styles.permissionBox}>
                        <Ionicons name="camera-off" size={50} color="#ef4444" />
                        <Text style={styles.permissionText}>نحتاج إذن الكاميرا لمسح الرمز</Text>
                        <TouchableOpacity onPress={requestPermission} style={styles.btn}>
                            <Text style={styles.btnText}>منح الإذن</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onClose} style={[styles.btn, styles.cancelBtn]}>
                            <Text style={styles.btnText}>إلغاء</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        );
    }

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={styles.container}>
                <CameraView
                    style={StyleSheet.absoluteFill}
                    facing="back"
                    onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                    barcodeScannerSettings={{
                        barcodeTypes: ["qr"],
                    }}
                />

                {/* Overlay */}
                <View style={styles.overlay}>
                    <View style={styles.topOverlay}>
                        <Text style={styles.scanText}>امسح QR Code الموجود على المنتج 📸</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={30} color="#fff" />
                        </TouchableOpacity>
                    </View>
                    
                    <View style={styles.middleRow}>
                        <View style={styles.sideOverlay} />
                        <View style={styles.scanFrame}>
                            <View style={[styles.corner, styles.tl]} />
                            <View style={[styles.corner, styles.tr]} />
                            <View style={[styles.corner, styles.bl]} />
                            <View style={[styles.corner, styles.br]} />
                            
                            {loading && (
                                <View style={styles.loadingOverlay}>
                                    <ActivityIndicator size="large" color="#fff" />
                                    <Text style={styles.loadingText}>جاري التحقق...</Text>
                                </View>
                            )}
                        </View>
                        <View style={styles.sideOverlay} />
                    </View>
                    
                    <View style={styles.bottomOverlay}>
                        <Text style={styles.instructionText}>ضع الرمز داخل المربع</Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
    },
    permissionBox: {
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 15,
        alignItems: 'center',
        margin: 20,
    },
    permissionText: {
        fontSize: 18,
        marginVertical: 15,
        textAlign: 'center',
    },
    btn: {
        backgroundColor: '#3b82f6',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        marginTop: 10,
        width: '100%',
        alignItems: 'center',
    },
    cancelBtn: {
        backgroundColor: '#6b7280',
    },
    btnText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    overlay: {
        flex: 1,
    },
    topOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 40,
    },
    bottomOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    middleRow: {
        flexDirection: 'row',
        height: 250,
    },
    sideOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    scanFrame: {
        width: 250,
        height: 250,
        borderColor: 'rgba(255,255,255,0.5)',
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: 20,
        height: 20,
        borderColor: '#3b82f6',
        borderWidth: 4,
    },
    tl: { top: -2, left: -2, borderRightWidth: 0, borderBottomWidth: 0 },
    tr: { top: -2, right: -2, borderLeftWidth: 0, borderBottomWidth: 0 },
    bl: { bottom: -2, left: -2, borderRightWidth: 0, borderTopWidth: 0 },
    br: { bottom: -2, right: -2, borderLeftWidth: 0, borderTopWidth: 0 },
    scanText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    instructionText: {
        color: '#d1d5db',
        fontSize: 14,
    },
    closeButton: {
        position: 'absolute',
        top: 40,
        right: 20,
        padding: 10,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        color: '#fff',
        marginTop: 10,
        fontWeight: 'bold',
    }
});
