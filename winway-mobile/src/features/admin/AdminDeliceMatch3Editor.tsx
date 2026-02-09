import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, TouchableOpacity, Image } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AdminLayout } from './components/AdminLayout';
import { Text } from '@components/Text';
import { Input } from '@components/Input';
import { Button } from '@components/Button';
import { LEVELS, LevelCategory } from '@games/delice-match3/data/levels';
import { PRODUCTS, ProductType, Product } from '@games/delice-match3/data/products';
import { getImageSource } from '@services/imageRegistry';

function ProductItem({ product, isSelected, onPress }: { product: Product, isSelected: boolean, onPress: () => void }) {
    const [error, setError] = useState(false);
    const imageSource = getImageSource(product.imageKey);

    // Debugging: Log if imageSource is missing
    useEffect(() => {
        if (!imageSource) {
            console.warn(`[AdminDeliceMatch3] Missing image source for key: ${product.imageKey}`);
        }
    }, [product.imageKey]);

    return (
        <TouchableOpacity 
            style={[styles.productItem, isSelected && styles.productSelected]}
            onPress={onPress}
        >
            {!error && imageSource ? (
                <Image 
                    source={imageSource} 
                    style={styles.productImage} 
                    resizeMode="contain" 
                    onError={(e) => {
                        console.warn(`[AdminDeliceMatch3] Image Load Error for ${product.imageKey}:`, e.nativeEvent.error);
                        setError(true);
                    }}
                />
            ) : (
                <View style={[styles.productImage, {
                    backgroundColor: product.color || '#e2e8f0', 
                    justifyContent: 'center', 
                    alignItems: 'center', 
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#cbd5e1'
                }]}>
                    <Text style={{fontSize: 20}}>🥛</Text>
                    {__DEV__ && <Text style={{fontSize: 8, color: '#333', textAlign: 'center'}}>{product.imageKey}</Text>}
                </View>
            )}
            <Text style={[styles.productName, isSelected && styles.productNameSelected]}>{product.name}</Text>
            {isSelected && (
                <View style={styles.checkBadge}>
                    <Text style={{color: '#fff', fontSize: 10}}>✓</Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

export function AdminDeliceMatch3Editor() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { id } = route.params || {};
    
    const existing = LEVELS.find(l => l.id === id);

    // Smart Mapping for Categories
    const CATEGORY_PRODUCTS: Record<string, ProductType[]> = {
        juice: ['delice_danao', 'delice_boire', 'delice_boire_panache', 'delice_ananas', 'delice_peche', 'delice_cerise'],
        dairy: ['delice_lait', 'delice_lben', 'delice_raieb', 'delice_lben_webp', 'delice_lait_delisso_mounet'],
        yogurt: ['delice_yaourt', 'delice_yaourt_pot', 'delice_max_fruits', 'delice_max_vanille', 'delice_mamzouj'],
        dessert: ['delice_delisso', 'delice_lait_delisso_fraise', 'delice_layer_3', 'delice_aro_vanille'],
        cheese: [], // Fallback to random
        water: [],  // Fallback to random
    };

    function getSmartSelection(cat: LevelCategory): ProductType[] {
        const preferred = CATEGORY_PRODUCTS[cat] || [];
        const selection = new Set(preferred);
        
        // Fill up to 5 with random other products
        const allIds = PRODUCTS.map(p => p.id);
        while (selection.size < 5) {
            const random = allIds[Math.floor(Math.random() * allIds.length)];
            selection.add(random);
        }
        
        return Array.from(selection);
    }

    const [category, setCategoryState] = useState<LevelCategory>(existing?.category || 'juice');
    const [moves, setMoves] = useState(existing?.moves?.toString() || '15');
    const [gridSize, setGridSize] = useState(existing?.gridSize?.toString() || '6');
    const [selectedProducts, setSelectedProducts] = useState<ProductType[]>(
        existing?.availableProducts || getSmartSelection('juice')
    );

    function setCategory(cat: LevelCategory) {
        setCategoryState(cat);
        // Auto-select products for the new category
        setSelectedProducts(getSmartSelection(cat));
    }

    function handleSave() {
        if (selectedProducts.length < 5) {
            Alert.alert('Validation Error', 'Please select at least 5 products for the Match 3 level to ensure proper gameplay.');
            return;
        }

        // Mock Save
        Alert.alert('Success', 'Level saved successfully!');
        nav.goBack();
    }

    function toggleProduct(productId: ProductType) {
        if (selectedProducts.includes(productId)) {
            setSelectedProducts(prev => prev.filter(p => p !== productId));
        } else {
            setSelectedProducts(prev => [...prev, productId]);
        }
    }

    return (
        <AdminLayout
            activeId="delice_match3"
            title={id ? `Edit Level ${id}` : "New Level"}
            subtitle="Configure game parameters"
            showBack
        >
            <ScrollView contentContainerStyle={styles.container}>
                <View style={styles.section}>
                    <Text style={styles.label}>Category</Text>
                    <View style={styles.categoryRow}>
                        {(['juice', 'dairy', 'cheese', 'water', 'dessert', 'yogurt'] as LevelCategory[]).map((cat) => (
                            <TouchableOpacity 
                                key={cat}
                                style={[styles.categoryBtn, category === cat && styles.categoryBtnActive]}
                                onPress={() => setCategory(cat)}
                            >
                                <Text style={[styles.categoryBtnText, category === cat && styles.categoryBtnTextActive]}>
                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.label}>Grid Size (e.g., 6, 7, 8)</Text>
                    <Input value={gridSize} onChangeText={setGridSize} keyboardType="numeric" placeholder="6" />
                </View>

                <View style={styles.section}>
                    <Text style={styles.label}>Moves Allowed</Text>
                    <Input value={moves} onChangeText={setMoves} keyboardType="numeric" placeholder="15" />
                </View>

                <View style={styles.section}>
                    <Text style={styles.label}>Allowed Products</Text>
                    <View style={styles.productsGrid}>
                        {PRODUCTS.map(product => {
                            const isSelected = selectedProducts.includes(product.id);
                            return (
                                <ProductItem 
                                    key={product.id}
                                    product={product}
                                    isSelected={isSelected}
                                    onPress={() => toggleProduct(product.id)}
                                />
                            );
                        })}
                    </View>
                    <Text style={styles.hint}>Select at least 5 products for gameplay diversity.</Text>
                </View>

                <Button 
                    title="Save Level" 
                    onPress={handleSave} 
                    style={{ marginTop: 20 }}
                />
            </ScrollView>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
    },
    section: {
        marginBottom: 20,
    },
    categoryRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    categoryBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: '#f1f5f9',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    categoryBtnActive: {
        backgroundColor: '#0ea5e9',
        borderColor: '#0ea5e9',
    },
    categoryBtnText: {
        color: '#64748b',
        fontWeight: '600',
    },
    categoryBtnTextActive: {
        color: '#fff',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1e293b',
        marginBottom: 8,
    },
    productsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    productItem: {
        width: '30%',
        aspectRatio: 1,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#e2e8f0',
        padding: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
    },
    productSelected: {
        borderColor: '#3b82f6',
        backgroundColor: '#eff6ff',
    },
    productImage: {
        width: '60%',
        height: '60%',
        marginBottom: 5,
    },
    productName: {
        fontSize: 10,
        color: '#64748b',
        textAlign: 'center',
    },
    productNameSelected: {
        color: '#3b82f6',
        fontWeight: 'bold',
    },
    checkBadge: {
        position: 'absolute',
        top: 5,
        right: 5,
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    hint: {
        fontSize: 12,
        color: '#94a3b8',
        marginTop: 5,
        fontStyle: 'italic',
    },
});
