import { useMenu } from '../useMenu';
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, Button } from 'react-native';
import { useSession } from '../session';
import ProductInfoPopup from './ProductInfoPopup';

const MenuPage = () => {
    const { user } = useSession();
    const { items: menuItems, loading, failed, retry } = useMenu();
    const [selectedProductId, setSelectedProductId] = useState(null);


    const renderItem = ({ item }) => (
        <View style={styles.itemContainer}>
            <Image source={{ uri: item.img }} style={styles.image} />
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.price}>{item.price} VNĐ</Text>
            <Button title="Details" onPress={() => setSelectedProductId(item.id)} />
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={menuItems}
                renderItem={renderItem}
                keyExtractor={item => String(item.id)}
        ListEmptyComponent={<View style={{ padding: 20 }}>
          <Text accessibilityLiveRegion="polite">
            {loading ? "Loading menu…" : failed ? "Could not load the menu." : "No items available."}
          </Text>
          {failed && <Button title="Retry" onPress={retry} />}
        </View>}
            />
            {selectedProductId !== null && (
                <ProductInfoPopup
                    productId={selectedProductId}
          userId={user?.id}
                    onClose={() => setSelectedProductId(null)}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    itemContainer: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#ccc',
        alignItems: 'center',
    },
    image: {
        width: 100,
        height: 100,
        marginBottom: 10,
    },
    name: {
        fontSize: 18,
        marginBottom: 5,
    },
    price: {
        fontSize: 16,
        color: '#888',
        marginBottom: 10,
    },
});

export default MenuPage;
