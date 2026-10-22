from rest_framework import serializers
from .models import VendorProfile, VendorProduct


class VendorProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = VendorProduct
        fields = ['id', 'name', 'price_rwf', 'description']


class VendorProfileSerializer(serializers.ModelSerializer):
    products = VendorProductSerializer(many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = VendorProfile
        fields = [
            'id', 'username', 'email', 'business_name', 'category',
            'description', 'phone', 'location', 'products_description',
            'plan', 'verification', 'rating', 'reply_time_minutes',
            'products', 'created_at',
        ]
        read_only_fields = ['id', 'verification', 'rating', 'created_at']