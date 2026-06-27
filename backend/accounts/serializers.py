from rest_framework import serializers
from .models import User, KYCDocument
import datetime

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

import datetime

class KYCQueueSerializer(serializers.ModelSerializer):
    user_name  = serializers.CharField(source='user.first_name')
    user_email = serializers.EmailField(source='user.email')
    user_role  = serializers.CharField(source='user.role')
    user_dob   = serializers.DateField(source='user.date_of_birth', allow_null=True)
    user_age   = serializers.SerializerMethodField()

    class Meta:
        model  = KYCDocument
        fields = ['id','user_name','user_email','user_role','user_dob','user_age',
                  'doc_type','doc_url','side','status','submitted_at','reviewed_at']

    def get_user_age(self, obj):
        dob = obj.user.date_of_birth
        if not dob:
            return None
        today = datetime.date.today()
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))