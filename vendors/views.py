from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import VendorProfile, VendorProduct
from .serializers import VendorProfileSerializer, VendorProductSerializer


class IsVendor(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and hasattr(request.user, 'vendor_profile')


class VendorProfileView(generics.RetrieveUpdateAPIView):
    """GET/PUT the logged-in user's vendor profile."""
    serializer_class = VendorProfileSerializer
    permission_classes = [permissions.IsAuthenticated, IsVendor]

    def get_object(self):
        return self.request.user.vendor_profile


class VendorSignupView(APIView):
    """
    Called when a user clicks 'Start free month' on a plan.
    Creates a VendorProfile stub with the chosen plan (no charge yet) 
    and returns it so the frontend can route to /vendor/profile.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan = request.data.get('plan', 'basic')
        if plan not in ('free', 'basic', 'pro'):
            return Response({'error': 'Invalid plan'}, status=400)

        # If already a vendor, just update plan (upgrade) and return
        if hasattr(request.user, 'vendor_profile'):
            vp = request.user.vendor_profile
            vp.plan = plan
            vp.save()
            return Response(VendorProfileSerializer(vp).data)

        vp = VendorProfile.objects.create(
            user=request.user,
            business_name=request.data.get('business_name', ''),
            category=request.data.get('category', ''),
            phone=request.data.get('phone', ''),
            location=request.data.get('location', ''),
            plan=plan,
            verification='pending',
        )
        return Response(VendorProfileSerializer(vp).data, status=201)


class VendorProductListCreateView(generics.ListCreateAPIView):
    serializer_class = VendorProductSerializer
    permission_classes = [permissions.IsAuthenticated, IsVendor]

    def get_queryset(self):
        return self.request.user.vendor_profile.products.all()

    def perform_create(self, serializer):
        serializer.save(vendor=self.request.user.vendor_profile)


class VendorProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = VendorProductSerializer
    permission_classes = [permissions.IsAuthenticated, IsVendor]

    def get_queryset(self):
        return self.request.user.vendor_profile.products.all()