package com.tlanguage.widget

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

class TLanguageGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val payload = WidgetSyncManager.load(context)
        provideContent {
            TLanguageWidgetContent(context = context, payload = payload)
        }
    }
}

@Composable
private fun TLanguageWidgetContent(context: Context, payload: WidgetSyncPayload) {
    val avatarDrawable = if (payload.selectedAvatar == "female") {
        R.drawable.avatar_female_widget
    } else {
        R.drawable.avatar_male_widget
    }

    val gestureDrawable = when (payload.widgetGestureId) {
        "gratitude_chin" -> R.drawable.gesture_gratitude_chin
        "morning_rise" -> R.drawable.gesture_morning_rise
        "meet_together" -> R.drawable.gesture_meet_together
        "help_support" -> R.drawable.gesture_help_support
        else -> R.drawable.gesture_greeting_wave
    }

    val launchIntent = Intent(Intent.ACTION_VIEW, Uri.parse(payload.deepLinkUrl)).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }

    Row(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ColorProvider(Color(0xFF131B29)))
            .cornerRadius(20.dp)
            .padding(12.dp)
            .clickable(actionStartActivity(launchIntent)),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Image(
            provider = ImageProvider(avatarDrawable),
            contentDescription = "T LANGUAGE sign language avatar",
            contentScale = ContentScale.Crop,
            modifier = GlanceModifier
                .width(76.dp)
                .height(110.dp)
                .cornerRadius(14.dp)
        )

        Spacer(modifier = GlanceModifier.width(12.dp))

        Column(modifier = GlanceModifier.defaultWeight()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(
                    provider = ImageProvider(R.drawable.tlanguage_logo),
                    contentDescription = "T LANGUAGE",
                    modifier = GlanceModifier.size(18.dp).cornerRadius(4.dp)
                )
                Spacer(modifier = GlanceModifier.width(6.dp))
                Text(
                    text = "T LANGUAGE",
                    style = TextStyle(
                        color = ColorProvider(Color(0xFFD8E4F8)),
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold
                    )
                )
                Spacer(modifier = GlanceModifier.defaultWeight())
                Image(
                    provider = ImageProvider(gestureDrawable),
                    contentDescription = "Sign gesture frame",
                    modifier = GlanceModifier.size(22.dp)
                )
            }

            Spacer(modifier = GlanceModifier.height(6.dp))

            Text(
                text = payload.englishText,
                maxLines = 2,
                style = TextStyle(
                    color = ColorProvider(Color.White),
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold
                )
            )

            Spacer(modifier = GlanceModifier.height(3.dp))

            Text(
                text = payload.mongolianText,
                maxLines = 2,
                style = TextStyle(
                    color = ColorProvider(Color(0xFF7EC8FF)),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            )

            Spacer(modifier = GlanceModifier.height(6.dp))

            Text(
                text = "Tap to open animated avatar",
                style = TextStyle(
                    color = ColorProvider(Color(0xFF8FA2BF)),
                    fontSize = 10.sp
                )
            )
        }
    }
}

class TLanguageWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TLanguageGlanceWidget()
}
