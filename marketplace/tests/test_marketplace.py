from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse
from profiles.models import Hobby
from marketplace.models import Listing, SellerReview


class MarketplaceTests(TestCase):
    def setUp(self):
        self.seller = User.objects.create_user(username="vendedor", email="vendedor@test.com", password="PassComplex123!")
        self.buyer = User.objects.create_user(username="comprador", email="comprador@test.com", password="PassComplex123!")
        self.hobby = Hobby.objects.create(name="Fitoterapia", slug="fitoterapia")

        self.listing = Listing.objects.create(
            seller=self.seller,
            hobby=self.hobby,
            title="Camilla de Masaje",
            slug="camilla-de-masaje",
            description="Camilla plegable en perfecto estado",
            price=150.00,
            listing_type="SALE",
            status="AVAILABLE"
        )

    def test_listing_detail_view(self):
        self.client.force_login(self.buyer)
        response = self.client.get(reverse("marketplace:listing_detail", kwargs={"slug": self.listing.slug}))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Camilla de Masaje")

    def test_listing_update_permissions(self):
        update_url = reverse("marketplace:listing_update", kwargs={"slug": self.listing.slug})

        # Comprador no es el vendedor -> 403 Forbidden
        self.client.force_login(self.buyer)
        res_forbidden = self.client.get(update_url)
        self.assertEqual(res_forbidden.status_code, 403)

        # Vendedor es el dueño -> 200 OK
        self.client.force_login(self.seller)
        res_ok = self.client.get(update_url)
        self.assertEqual(res_ok.status_code, 200)

    def test_add_seller_review_and_open_redirect_protection(self):
        self.client.force_login(self.buyer)
        review_url = reverse("marketplace:add_seller_review", kwargs={"username": self.seller.username})

        # 1. Enviar reseña con intento de Open Redirect malicioso
        payload = {
            "rating": 5,
            "comment": "Gran vendedor, muy puntual.",
            "next": "https://sitio-malicioso-phishing.com/login"
        }
        response = self.client.post(review_url, payload)

        # Debe crear la reseña
        self.assertTrue(SellerReview.objects.filter(seller=self.seller, reviewer=self.buyer).exists())

        # Debe RECHAZAR la URL externa y redirigir a listing_list
        self.assertRedirects(response, reverse("marketplace:listing_list"), fetch_redirect_response=False)

    def test_cannot_review_oneself(self):
        self.client.force_login(self.seller)
        review_url = reverse("marketplace:add_seller_review", kwargs={"username": self.seller.username})
        response = self.client.post(review_url, {"rating": 5, "comment": "Soy el mejor"})
        
        self.assertFalse(SellerReview.objects.filter(seller=self.seller, reviewer=self.seller).exists())
        self.assertRedirects(response, reverse("marketplace:listing_list"), fetch_redirect_response=False)

    def test_non_staff_cannot_select_or_submit_agora_in_marketplace(self):
        agora, _ = Hobby.objects.get_or_create(name="Ágora", slug="agora")
        from marketplace.forms import ListingForm

        # 1. El queryset del formulario no debe incluir Ágora para usuario común
        form = ListingForm(user=self.seller)
        self.assertNotIn(agora, form.fields["hobby"].queryset)

        # 2. Si intenta forzar Ágora en el POST
        form_post = ListingForm(
            data={
                "hobby": agora.pk,
                "title": "Intento venta institucional",
                "description": "Descripción de prueba para verificar seguridad",
                "price": 99.00,
                "listing_type": "SALE",
                "status": "AVAILABLE",
            },
            user=self.seller,
        )
        self.assertFalse(form_post.is_valid())
        self.assertIn("hobby", form_post.errors)

    def test_staff_can_select_agora_in_marketplace(self):
        agora, _ = Hobby.objects.get_or_create(name="Ágora", slug="agora")
        staff_user = User.objects.create_user(
            username="staff_market", email="staff_m@test.com", password="PassComplex123!", is_staff=True
        )
        from marketplace.forms import ListingForm

        form = ListingForm(user=staff_user)
        self.assertIn(agora, form.fields["hobby"].queryset)

        form_post = ListingForm(
            data={
                "hobby": agora.pk,
                "title": "Publicación Oficial de Equipamiento",
                "description": "Donación institucional o venta oficial",
                "price": 0.00,
                "listing_type": "OTHER",
                "status": "AVAILABLE",
            },
            user=staff_user,
        )
        self.assertTrue(form_post.is_valid(), form_post.errors)

    def test_listing_create_form_header_and_spinner_markup(self):
        self.client.force_login(self.seller)
        response = self.client.get(reverse("marketplace:listing_create"))
        self.assertEqual(response.status_code, 200)

        # Cabecera verde oscuro con título blanco explícito
        self.assertContains(response, 'class="card-header bg-primary text-white p-4"')
        self.assertContains(response, '<h2 class="h4 mb-0 text-white" id="listing-form-title">')
        self.assertContains(response, "Publicar Nuevo Anuncio")

        # Botón submit con spinner, icono y texto de carga
        self.assertContains(response, 'id="submit-btn"')
        self.assertContains(response, 'id="btn-spinner"')
        self.assertContains(response, 'id="btn-icon"')
        self.assertContains(response, 'id="btn-text"')
        self.assertContains(response, 'data-loading-text="Publicando anuncio..."')
        self.assertContains(response, "Publicar Anuncio")
        self.assertContains(response, "community-hub.js")
        self.assertContains(response, "style.css")

    def test_listing_update_form_header_and_spinner_markup(self):
        self.client.force_login(self.seller)
        response = self.client.get(reverse("marketplace:listing_update", kwargs={"slug": self.listing.slug}))
        self.assertEqual(response.status_code, 200)

        # Cabecera verde oscuro con título blanco explícito en edición
        self.assertContains(response, 'class="card-header bg-primary text-white p-4"')
        self.assertContains(response, '<h2 class="h4 mb-0 text-white" id="listing-form-title">')
        self.assertContains(response, f"Editar Anuncio: {self.listing.title}")

        # Botón submit con spinner, icono y texto de carga en edición
        self.assertContains(response, 'id="submit-btn"')
        self.assertContains(response, 'id="btn-spinner"')
        self.assertContains(response, 'id="btn-icon"')
        self.assertContains(response, 'id="btn-text"')
        self.assertContains(response, 'data-loading-text="Guardando cambios..."')
        self.assertContains(response, "Guardar Cambios")

    def test_listing_create_and_update_post_flow(self):
        self.client.force_login(self.seller)

        # 1. Creación vía POST
        create_response = self.client.post(
            reverse("marketplace:listing_create"),
            data={
                "hobby": self.hobby.pk,
                "title": "Aceites Esenciales Bio",
                "description": "Lote completo de aceites esenciales para consulta",
                "price": "45.00",
                "listing_type": "SALE",
                "status": "AVAILABLE",
            },
        )
        created_listing = Listing.objects.get(title="Aceites Esenciales Bio")
        self.assertEqual(created_listing.seller, self.seller)
        self.assertRedirects(
            create_response,
            reverse("marketplace:listing_detail", kwargs={"slug": created_listing.slug}),
            fetch_redirect_response=False,
        )

        # 2. Edición vía POST
        update_response = self.client.post(
            reverse("marketplace:listing_update", kwargs={"slug": created_listing.slug}),
            data={
                "hobby": self.hobby.pk,
                "title": "Aceites Esenciales Bio Actualizados",
                "description": "Lote actualizado con difusor incluido",
                "price": "55.00",
                "listing_type": "SALE",
                "status": "RESERVED",
            },
        )
        created_listing.refresh_from_db()
        self.assertEqual(created_listing.title, "Aceites Esenciales Bio Actualizados")
        self.assertEqual(created_listing.status, "RESERVED")
        self.assertRedirects(
            update_response,
            reverse("marketplace:listing_detail", kwargs={"slug": created_listing.slug}),
            fetch_redirect_response=False,
        )
