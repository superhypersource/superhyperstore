package zed.rainxch.home.presentation.model

import androidx.compose.runtime.Immutable

@Immutable
data class SponsorBannerUi(
    val id: String,
    val title: String,
    val tagline: String,
    val ctaLabel: String,
    val targetUrl: String,
    val badge: String,
)
