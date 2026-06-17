from rest_framework import serializers
from .models import User, KYCDocument

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['first_name', 'last_name','email', 'phone', 'role', 'password','confirm']

    def validate(self, data):
        if data['password'] != data['confirm']:
            raise serializers.ValidationError({'confirm': "Passwords do not match."})
        if User.objects.filter(email=data['email']).exists():
            raise serializers.ValidationError({'email': "Email is already in use."})
        return data
    
    def create(self, validated_data):
        validated_data.pop('confirm')
        return User.objects.create_user(**validated_data)
    
class KYCDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = KYCDocument
        fields = ['id', 'doc_type', 'doc_url','side','status', 'submitted_at','reviewed_at']

class KYCQueueSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.first_name')
    user_email = serializers.EmailField(source='user.email')
    user_role = serializers.CharField(source='user.role')

    class Meta:
        model = KYCDocument
        fields = ['id', 'user_name','user_email','user_role', 'doc_type', 'doc_url','side','status', 'submitted_at','reviewed_at']