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
        fields = ['id', 'doc_type', 'document','side','status', 'submitted_at','reviewed_at']

import datetime

class KYCQueueSerializer(serializers.ModelSerializer):
    user_name      = serializers.CharField(source='user.first_name')
    user_last_name = serializers.CharField(source='user.last_name')
    user_email     = serializers.EmailField(source='user.email')
    user_phone     = serializers.CharField(source='user.phone')
    user_role      = serializers.CharField(source='user.role')
    user_dob       = serializers.DateField(source='user.date_of_birth', allow_null=True)
    user_age       = serializers.SerializerMethodField()
    profile        = serializers.SerializerMethodField()

    class Meta:
        model  = KYCDocument
        fields = ['id','user_name','user_last_name','user_email','user_phone','user_role',
                  'user_dob','user_age','profile',
                  'doc_type','document','side','status','submitted_at','reviewed_at']

    def get_user_age(self, obj):
        dob = obj.user.date_of_birth
        if not dob:
            return None
        today = datetime.date.today()
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    def get_profile(self, obj):
        # Only real registered accounts that went through trial-claim
        # promotion (matchmaking seekers) have a profiles.Profile row — a
        # plain wedding-only signup or a vendor won't, so this is
        # deliberately optional rather than assumed present.
        from profiles.models import Profile
        profile = Profile.objects.filter(user=obj.user).first()
        if not profile:
            return None
        return {
            'gender': profile.gender,
            'district': profile.district,
            'province': profile.province,
            'religion': profile.religion,
            'caste': profile.caste,
            'family_background': profile.family_background,
            'profession_title': profile.profession_title,
            'civil_status': profile.civil_status,
            'bio': profile.bio,
        }