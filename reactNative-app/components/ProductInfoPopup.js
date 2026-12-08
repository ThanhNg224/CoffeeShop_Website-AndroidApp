import { mobileApi } from '../apiBase';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, Modal, TouchableOpacity, Button, TextInput, ActivityIndicator } from 'react-native';

const ProductInfoPopup = ({ productId, userId, onClose }) => {
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [orderSuccess, setOrderSuccess] = useState(false);

    const [failed, setFailed] = useState(false);
    const [ordering, setOrdering] = useState(false);
    const [orderFailed, setOrderFailed] = useState(false);
    const inFlight = useRef(false);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setFailed(false);
        mobileApi.product(productId, controller.signal).then(
            (item) => { if (!controller.signal.aborted) { setProduct(item); setLoading(false); } },
            () => { if (!controller.signal.aborted) { setFailed(true); setLoading(false); } },
        );
        return () => controller.abort();
    }, [productId]);

    const handleOrder = async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        setOrdering(true);
        setOrderFailed(false);
        setOrderSuccess(false);
        try {
            await mobileApi.order(productId, userId, quantity);
            setOrderSuccess(true);
        } catch {
            setOrderFailed(true);
        } finally {
            inFlight.current = false;
            setOrdering(false);
        }
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Text style={styles.closeButtonText}>&times;</Text>
                    </TouchableOpacity>
                    {loading && <ActivityIndicator accessibilityLabel="Loading product" />}
                    {failed && <Text>Could not load the product.</Text>}
                    {!loading && !failed && product && (
                        <>
                            <Text style={styles.modalTitle}>{product.name}</Text>
                            <Image source={{ uri: product.img }} style={styles.modalImage} />
                            <Text style={styles.modalPrice}>Price: {product.price} VNĐ</Text>
                            <Text style={styles.modalDescription}>{product.description}</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Quantity"
                                keyboardType="number-pad"
                                value={String(quantity)}
                                onChangeText={text => setQuantity(Number(text))}
                            />
                            <Button title={ordering ? "Ordering…" : "Order"} onPress={handleOrder}
                                disabled={userId == null || ordering || !Number.isSafeInteger(quantity) || quantity < 1} />
                            {userId == null && <Text>Sign in to place an order.</Text>}
                            {orderFailed && <Text>Could not place the order. Please check your order before retrying.</Text>}
                            {orderSuccess && <Text style={styles.successMessage}>Order placed successfully!</Text>}
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    modalContainer: {
        width: '80%',
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 20,
        alignItems: 'center'
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 10,
    },
    closeButtonText: {
        fontSize: 24,
        color: '#000'
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10
    },
    modalImage: {
        width: 100,
        height: 100,
        marginBottom: 10
    },
    modalPrice: {
        fontSize: 18,
        color: '#888',
        marginBottom: 10
    },
    modalDescription: {
        fontSize: 16,
        marginBottom: 20
    },
    input: {
        height: 40,
        borderColor: 'gray',
        borderWidth: 1,
        marginBottom: 10,
        width: '100%',
        paddingHorizontal: 10
    },
    successMessage: {
        color: 'green',
        marginTop: 10,
    }
});

export default ProductInfoPopup;
