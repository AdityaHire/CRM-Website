from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Contact, Company, Deal, Task, Note


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'password')

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name')
        read_only_fields = ('id',)


# ── Company ──────────────────────────────────────────────────────────────────

class CompanySerializer(serializers.ModelSerializer):
    contact_count = serializers.SerializerMethodField()
    deal_count = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = '__all__'
        read_only_fields = ('owner', 'created_at', 'updated_at')

    def get_contact_count(self, obj):
        return obj.contacts.count()

    def get_deal_count(self, obj):
        return obj.deals.count()


# ── Contact ───────────────────────────────────────────────────────────────────

class ContactSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    company_name = serializers.SerializerMethodField()

    class Meta:
        model = Contact
        fields = '__all__'
        read_only_fields = ('owner', 'created_at', 'updated_at')

    def get_company_name(self, obj):
        return obj.company.name if obj.company else None


# ── Deal ──────────────────────────────────────────────────────────────────────

class DealSerializer(serializers.ModelSerializer):
    contact_name = serializers.SerializerMethodField()
    company_name = serializers.SerializerMethodField()

    class Meta:
        model = Deal
        fields = '__all__'
        read_only_fields = ('owner', 'created_at', 'updated_at')

    def get_contact_name(self, obj):
        return str(obj.contact) if obj.contact else None

    def get_company_name(self, obj):
        return obj.company.name if obj.company else None


# ── Task ──────────────────────────────────────────────────────────────────────

class TaskSerializer(serializers.ModelSerializer):
    contact_name = serializers.SerializerMethodField()
    deal_title = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = '__all__'
        read_only_fields = ('owner', 'created_at', 'updated_at')

    def get_contact_name(self, obj):
        return str(obj.contact) if obj.contact else None

    def get_deal_title(self, obj):
        return obj.deal.title if obj.deal else None


# ── Note ──────────────────────────────────────────────────────────────────────

class NoteSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()
    contact_name = serializers.SerializerMethodField()
    deal_title = serializers.SerializerMethodField()
    company_name = serializers.SerializerMethodField()

    class Meta:
        model = Note
        fields = '__all__'
        read_only_fields = ('owner', 'created_at', 'updated_at')

    def get_owner_name(self, obj):
        return obj.owner.get_full_name() or obj.owner.username

    def get_contact_name(self, obj):
        return str(obj.contact) if obj.contact else None

    def get_deal_title(self, obj):
        return obj.deal.title if obj.deal else None

    def get_company_name(self, obj):
        return obj.company.name if obj.company else None


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardSerializer(serializers.Serializer):
    total_contacts = serializers.IntegerField()
    total_companies = serializers.IntegerField()
    total_deals = serializers.IntegerField()
    total_deal_value = serializers.DecimalField(max_digits=14, decimal_places=2)
    deals_by_stage = serializers.DictField()
    tasks_due_soon = TaskSerializer(many=True)
    recent_contacts = ContactSerializer(many=True)
    won_deal_value = serializers.DecimalField(max_digits=14, decimal_places=2)
