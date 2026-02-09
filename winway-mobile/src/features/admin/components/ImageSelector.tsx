import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Image, Modal, ScrollView} from 'react-native';
import {getAvailableImages, getImageSource} from '@services/imageRegistry';

interface Props {
    selectedKey?: string | null;
    onSelect: (key: string) => void;
}

export function ImageSelector({selectedKey, onSelect}: Props) {
    const [modalVisible, setModalVisible] = React.useState(false);
    const availableKeys = getAvailableImages();

    const selectedSource = getImageSource(selectedKey);

    return (
        <View>
            <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.selector}>
                {selectedKey && selectedSource ? (
                    <View style={styles.previewContainer}>
                        <Image source={selectedSource} style={styles.preview} resizeMode="contain" />
                        <Text style={styles.keyText}>{selectedKey}</Text>
                    </View>
                ) : (
                    <View style={styles.placeholder}>
                        <Text style={{fontSize: 20, color: '#64748b'}}>🖼️</Text>
                        <Text style={styles.placeholderText}>Select Local Image</Text>
                    </View>
                )}
            </TouchableOpacity>

            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.header}>
                            <Text style={styles.title}>Select Asset</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Text style={{fontSize: 18, color: '#333'}}>✖️</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView contentContainerStyle={styles.grid}>
                            {availableKeys.map(key => (
                                <TouchableOpacity
                                    key={key}
                                    style={[styles.gridItem, selectedKey === key && styles.selectedItem]}
                                    onPress={() => {
                                        onSelect(key);
                                        setModalVisible(false);
                                    }}
                                >
                                    <Image source={getImageSource(key)!} style={styles.gridImage} resizeMode="contain" />
                                    <Text style={styles.gridText} numberOfLines={1}>{key}</Text>
                                </TouchableOpacity>
                            ))}
                            {availableKeys.length === 0 && (
                                <Text style={{padding: 20, textAlign: 'center'}}>No local images found in registry.</Text>
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    selector: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        padding: 10,
        backgroundColor: '#f8fafc',
        minHeight: 60,
        justifyContent: 'center',
    },
    previewContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    preview: {
        width: 40,
        height: 40,
        borderRadius: 4,
        backgroundColor: '#fff',
    },
    keyText: {
        fontSize: 14,
        color: '#334155',
        fontWeight: '500',
    },
    placeholder: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    placeholderText: {
        color: '#64748b',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 12,
        maxHeight: '80%',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        justifyContent: 'center',
    },
    gridItem: {
        width: '30%',
        aspectRatio: 1,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        padding: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    selectedItem: {
        borderColor: '#f43f5e',
        backgroundColor: '#fff1f2',
    },
    gridImage: {
        width: '80%',
        height: '70%',
        marginBottom: 5,
    },
    gridText: {
        fontSize: 10,
        color: '#333',
    },
});
