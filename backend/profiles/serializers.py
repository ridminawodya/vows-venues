from rest_framework import serializers
from django.db.models import Q
from profiles.models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult, UserAction, MatchInterest


class HardConstraintSerializer(serializers.ModelSerializer):
    class Meta:
        model = HardConstraint
        fields = ['id', 'field_name', 'operator', 'value', 'constraint_type', 'weight']


class SoftPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = SoftPreference
        fields = ['id', 'attribute', 'weight', 'target_value']


class HoroscopeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Horoscope
        fields = ['id', 'file', 'matching_enabled', 'status', 'uploaded_at']
        read_only_fields = ['status']


class ProfileSerializer(serializers.ModelSerializer):
    age = serializers.ReadOnlyField()
    hard_constraints = HardConstraintSerializer(many=True, read_only=True)
    soft_preferences = SoftPreferenceSerializer(many=True, read_only=True)

    # Not Profile fields — pulled from / written to the linked User account,
    # since login contact info lives there, not on Profile.
    phone = serializers.CharField(source='user.phone', required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    # education_level is an EducationLevel FK (small int code) — the
    # dashboard just wants a plain text label, not a dropdown wired to a
    # reference table, so expose/accept it as a string and resolve the FK
    # under the hood.
    education_level_label = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'id', 'full_name', 'gender', 'date_of_birth', 'age', 'religion', 'caste',
            'district', 'province', 'height_cm', 'education_level', 'education_level_label',
            'profession_category', 'profession_title', 'lifestyle_tags', 'bio',
            'family_background', 'expectations', 'photo', 'phone', 'email',
            'profile_completion_pct', 'is_verified', 'hard_constraints', 'soft_preferences',
        ]
        read_only_fields = ['profile_completion_pct', 'is_verified', 'education_level']

    def get_education_level_label(self, obj):
        return obj.education_level.label if obj.education_level else ''

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', None)
        label = self.initial_data.get('education_level_label')
        if label is not None:
            label = label.strip()
            if label:
                from profiles.models import EducationLevel
                level, _ = EducationLevel.objects.get_or_create(
                    label__iexact=label, defaults={'label': label, 'code': _next_education_code()}
                )
                instance.education_level = level
            else:
                instance.education_level = None

        instance = super().update(instance, validated_data)

        if user_data and 'phone' in user_data:
            instance.user.phone = user_data['phone']
            instance.user.save(update_fields=['phone'])

        return instance


def _next_education_code():
    from profiles.models import EducationLevel
    last = EducationLevel.objects.order_by('-code').first()
    return (last.code + 1) if last else 1


class ProfileCardSerializer(serializers.ModelSerializer):
    """Lightweight, anonymized — what the OTHER side sees in match results."""
    display_id = serializers.SerializerMethodField()
    age = serializers.ReadOnlyField()

    class Meta:
        model = Profile
        # 'id' is included for the frontend to log UserActions against
        # (View Details / Save / Skip) — never render it in the UI, only display_id.
        fields = ['id', 'display_id', 'age', 'religion', 'district']

    def get_display_id(self, obj):
        return f"SK{1000 + obj.id}"


class MatchResultSerializer(serializers.ModelSerializer):
    candidate = ProfileCardSerializer(source='profile_b', read_only=True)

    class Meta:
        model = MatchResult
        fields = [
            'candidate', 'hard_constraints_passed', 'hard_constraints_total',
            'soft_preference_score', 'horoscope_status', 'horoscope_score', 'overall_score',
        ]


class UserActionSerializer(serializers.ModelSerializer):
    """
    Logs every interaction (viewed / saved / skipped / reported) between
    two profiles. This is the dataset Step 1 toward ML is built on — without
    real logged interactions, there's nothing to eventually train on.
    """
    target_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = UserAction
        fields = ['id', 'target_id', 'action', 'created_at']
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        target_id = validated_data.pop('target_id')
        profile = self.context['request'].user.profile
        # get_or_create avoids duplicate rows if the same action fires twice
        # (e.g. double-click), since (profile, target, action) is unique together
        action, _ = UserAction.objects.get_or_create(
            profile=profile, target_id=target_id, action=validated_data['action'],
        )
        return action
    

class MatchInterestSerializer(serializers.ModelSerializer):
    # Anonymous matchmaking: the real name never goes over the wire until
    # both sides have explicitly confirmed they're a couple (see
    # MatchCardSerializer.get_full_name) — not just once contact is paid
    # for. This previously leaked real names via initiator.full_name /
    # target.full_name regardless of unlock status; both fields are now
    # permanently null here since nothing legitimately needs a name from
    # this endpoint (the frontend shows "Anonymous Match" instead).
    initiator_name = serializers.SerializerMethodField()
    target_name = serializers.SerializerMethodField()
    mutual = serializers.ReadOnlyField()
    contact_unlocked = serializers.ReadOnlyField()
    profile_revealed = serializers.ReadOnlyField()
    my_reveal_requested = serializers.SerializerMethodField()
    partner_reveal_requested = serializers.SerializerMethodField()
    direction = serializers.SerializerMethodField()

    def get_direction(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        return 'sent' if obj.initiator_id == request.user.profile.id else 'received'

    def get_initiator_name(self, obj):
        return None

    def get_target_name(self, obj):
        return None

    def _am_i_initiator(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        return obj.initiator_id == request.user.profile.id

    def get_my_reveal_requested(self, obj):
        am_i_initiator = self._am_i_initiator(obj)
        if am_i_initiator is None:
            return False
        return obj.initiator_wants_reveal if am_i_initiator else obj.target_wants_reveal

    def get_partner_reveal_requested(self, obj):
        am_i_initiator = self._am_i_initiator(obj)
        if am_i_initiator is None:
            return False
        return obj.target_wants_reveal if am_i_initiator else obj.initiator_wants_reveal

    class Meta:
        model = MatchInterest
        fields = [
            'id', 'initiator', 'initiator_name', 'target', 'target_name',
            'status', 'photo_unlocked', 'mutual', 'contact_unlocked',
            'profile_revealed', 'my_reveal_requested', 'partner_reveal_requested',
            'created_at', 'responded_at',
            'direction'
        ]
        read_only_fields = ['status', 'photo_unlocked', 'created_at', 'responded_at']
 
 
class MatchCardSerializer(serializers.ModelSerializer):
    """
    Flat shape matching what useMatchInterface.tsx / MatchProfileCard.tsx
    already expect from GET /profiles/ — see fetchProfile() in
    useMatchInterface.tsx for the exact field list this mirrors.
 
    Phone/email are only populated once the CALLING user's MatchInterest
    toward this candidate has contact_unlocked=True — otherwise they come
    back null, same as the frontend's "locked" state expects.
    """
    age_range = serializers.SerializerMethodField()
    education_level = serializers.SerializerMethodField()
    height_range = serializers.SerializerMethodField()
    profession = serializers.CharField(source='profession_title')
    interests = serializers.ListField(source='lifestyle_tags')
    compatibility = serializers.SerializerMethodField()
    compatibility_breakdown = serializers.SerializerMethodField()
    is_kyc_verified = serializers.BooleanField(source='is_verified')
    biography = serializers.CharField(source='bio')
    phone = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()
    # Anonymous matchmaking: the real name never goes over the wire until
    # both sides have explicitly confirmed they're a couple — not just
    # once chat/contact is paid for. Everything else on this serializer
    # (age, district, profession, bio, etc.) is fair game at any stage.
    full_name = serializers.SerializerMethodField()
    photo = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'id', 'full_name', 'age', 'age_range', 'province', 'district',
            'education_level', 'religion', 'height_range', 'profession',
            'profession_category', 'interests', 'compatibility', 'compatibility_breakdown',
            'is_kyc_verified', 'biography', 'family_background',
            'expectations', 'phone', 'email', 'photo',
        ]
 
    def get_age_range(self, obj):
        return f"{max(obj.age - 2, 18)} - {obj.age + 2}"
 
    def get_education_level(self, obj):
        return obj.education_level.label if obj.education_level else ""
 
    def get_height_range(self, obj):
        if not obj.height_cm:
            return ""
        return f"{obj.height_cm - 3}cm - {obj.height_cm + 3}cm"
 
    def _trial_pair(self, obj):
        """Returns (candidate_trial, my_trial, my_prefs) when both this
        viewer and the candidate came through the matchmaking trial flow
        (profiles.Profile.source_personal_info), else None — shared by
        get_compatibility and get_compatibility_breakdown so they agree on
        which pair of records they're scoring."""
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        me = request.user.profile
        my_trial = getattr(me, 'source_personal_info', None)
        candidate_trial = getattr(obj, 'source_personal_info', None)
        if not (my_trial and candidate_trial):
            return None
        from matchmaking.models import PartnerPreference
        my_prefs = PartnerPreference.objects.filter(personal_info=my_trial).first()
        return candidate_trial, my_trial, my_prefs

    def get_compatibility(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return 0
        me = request.user.profile

        # Prefer the richer matchmaking-trial algorithm when both sides have
        # a linked trial record. This is checked FIRST, ahead of the
        # MatchResult cache below: that cache is never populated in normal
        # operation (recompute_matches_for_user is an async task nobody
        # actually triggers in this environment — see matching/tasks.py), so
        # a stale row left over from a one-off manual /recompute/ call could
        # otherwise show a different, out-of-date percentage than the one
        # this same pair would get computed fresh right now — the exact
        # "two different numbers for the same person" inconsistency this
        # ordering avoids.
        trial_pair = self._trial_pair(obj)
        if trial_pair:
            try:
                from matchmaking.views import compute_compatibility
                candidate_trial, my_trial, my_prefs = trial_pair
                return float(compute_compatibility(candidate_trial, my_trial, my_prefs))
            except Exception:
                pass

        mr = MatchResult.objects.filter(profile_a=me, profile_b=obj).first()
        if mr:
            return float(mr.overall_score)

        # No trial data on one/both sides and no cached MatchResult — compute
        # live via MatchEngine (profile/constraint based) as a last resort,
        # rather than showing a misleading 0% match.
        try:
            from matching.legacy_engine import MatchEngine
            result = MatchEngine().score_pair(me, obj)
            return float(result['overall_score']) if result else 0
        except Exception:
            return 0

    def get_compatibility_breakdown(self, obj):
        # Only available via the trial-linked algorithm — the MatchResult
        # cache and MatchEngine fallback don't compute per-category scores,
        # so there's nothing meaningful to break down for those pairs.
        trial_pair = self._trial_pair(obj)
        if not trial_pair:
            return None
        try:
            from matchmaking.views import compute_compatibility_breakdown
            candidate_trial, my_trial, my_prefs = trial_pair
            return compute_compatibility_breakdown(candidate_trial, my_trial, my_prefs)
        except Exception:
            return None

    def _my_interest(self, obj):
        # Symmetric on purpose: `obj` is whichever profile the CALLER is
        # viewing, and the caller can be on either side of the
        # MatchInterest — the initiator (who sent it) or the target (who
        # received it). Looking up initiator-only meant the target's side
        # of a mutual match never saw contact_unlocked/photo_unlocked/
        # profile_revealed at all, no matter how far the match progressed.
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        me = request.user.profile
        return MatchInterest.objects.filter(
            Q(initiator=me, target=obj) | Q(initiator=obj, target=me)
        ).first()
 
    def get_phone(self, obj):
        interest = self._my_interest(obj)
        return obj.user.phone if (interest and interest.contact_unlocked) else None

    def get_email(self, obj):
        interest = self._my_interest(obj)
        return obj.user.email if (interest and interest.contact_unlocked) else None

    def get_full_name(self, obj):
        # Name reveals once contact is unlocked (paid chat), same gate as
        # phone/email above — there's no reason to keep it hidden through
        # chat only to reveal it again at couple confirmation, since a
        # confirmed couple already knows who they're chatting with.
        interest = self._my_interest(obj)
        return obj.full_name if (interest and interest.contact_unlocked) else None

    def get_photo(self, obj):
        # Photo has its own paid unlock step (photo_unlocked) ahead of full
        # contact_unlocked — see MatchInterestPayPhotoView — but a couple
        # who went straight to contact_unlocked (e.g. mutual accept) should
        # also see it rather than staying stuck behind a separate paywall.
        interest = self._my_interest(obj)
        if interest and (interest.photo_unlocked or interest.contact_unlocked):
            return obj.photo or None
        return None