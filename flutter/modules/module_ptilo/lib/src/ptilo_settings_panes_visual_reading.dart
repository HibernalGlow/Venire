part of 'ptilo_settings_panes_visual.dart';

extension _PtiloVisualSettingsReadingPanes on PtiloVisualSettingsDetailPane {
  List<Widget> _buildPulseHubPane(BuildContext context) {
    final enabled = settingsStore.boolValue('navigation.pulseHubEnabled', true);
    final autoCarousel = settingsStore.boolValue(
      'navigation.pulseHubAutoCarousel',
      true,
    );
    final interval = settingsStore.intValue(
      'navigation.pulseHubCarouselIntervalSeconds',
      6,
    );
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.notifications_pulse_hub_config,
        subtitle: t
            .ptilo
            .desktop_sidebar_middle_notifications_mobile_top_bar_micro_capsules_and_auto_carousel_rhythm,
        child: Column(
          children: [
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: t.ptilo.enable_pulse_hub,
                  value: enabled,
                  onChanged: (v) =>
                      settingsStore.setValue('navigation.pulseHubEnabled', v),
                ),
                VenireSettingToggle(
                  title: t.ptilo.auto_carousel_notifications_quick_components,
                  value: autoCarousel,
                  onChanged: (v) => settingsStore.setValue(
                    'navigation.pulseHubAutoCarousel',
                    v,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Text(t.ptilo.carousel_interval),
                Expanded(
                  child: M3ESlider(
                    value: interval.toDouble().clamp(3, 20),
                    min: 3,
                    max: 20,
                    divisions: 17,
                    onChanged: (v) => settingsStore.setValue(
                      'navigation.pulseHubCarouselIntervalSeconds',
                      v.round(),
                    ),
                  ),
                ),
                Text('${interval}s'),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildReaderPane(BuildContext context) {
    return [
      VenireImageReaderSettingsHost(
        fallback: (_) => _buildStandaloneImageReaderFallback(),
      ),
      VenireNovelReaderSettingsHost(
        fallback: (_) => _buildStandaloneNovelReaderFallback(),
      ),
    ];
  }

  Widget _buildStandaloneImageReaderFallback() {
    final readerMode = settingsStore.stringValue('reader.mode', 'paged');
    final rtl = settingsStore.boolValue('reader.rightToLeft', false);
    return PtiloSettingsGroupCard(
      title: t.ptilo.multi_image_manga_reader_engine_independent_fallback,
      subtitle: t
          .ptilo
          .uses_the_ptilo_local_fallback_config_when_the_rossi_module_is_not_loaded,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              for (final m in [
                ('paged', t.ptilo.paged_browsing),
                ('adaptive', t.ptilo.adaptive_long_strip),
                ('v3_shaft', t.ptilo.v3_reader),
              ])
                ChoiceChip(
                  label: Text(m.$2),
                  selected: readerMode == m.$1,
                  onSelected: (_) =>
                      settingsStore.setValue('reader.mode', m.$1),
                ),
            ],
          ),
          const SizedBox(height: 8),
          VenireSwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(t.ptilo.right_open_manga_reading_direction_rtl),
            value: rtl,
            onChanged: (v) => settingsStore.setValue('reader.rightToLeft', v),
          ),
        ],
      ),
    );
  }

  Widget _buildStandaloneNovelReaderFallback() {
    final novelFont = settingsStore.intValue('novelReader.fontSizeSp', 17);
    final autoRestore = settingsStore.boolValue(
      'novelReader.autoRestoreProgress',
      true,
    );
    return PtiloSettingsGroupCard(
      title: t.ptilo.novel_reader_typography_independent_fallback,
      subtitle: t
          .ptilo
          .uses_the_ptilo_local_fallback_config_when_the_fushi_module_is_not_loaded,
      child: Column(
        children: [
          Row(
            children: [
              Text(t.ptilo.body_font_size),
              Expanded(
                child: M3ESlider(
                  value: novelFont.toDouble().clamp(13, 28),
                  min: 13,
                  max: 28,
                  divisions: 15,
                  onChanged: (v) => settingsStore.setValue(
                    'novelReader.fontSizeSp',
                    v.round(),
                  ),
                ),
              ),
              Text('${novelFont}sp'),
            ],
          ),
          VenireSwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(
              t.ptilo.silently_restore_the_last_reading_progress_each_time,
            ),
            value: autoRestore,
            onChanged: (v) =>
                settingsStore.setValue('novelReader.autoRestoreProgress', v),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildBrowsePane(BuildContext context) {
    final recordHistory = settingsStore.boolValue(
      'browsing.recordHistory',
      true,
    );
    final privateBookmark = settingsStore.boolValue(
      'bookmark.privateByDefault',
      false,
    );
    final filterRankBookmarked = settingsStore.boolValue(
      'browsing.filterRankBookmarked',
      false,
    );
    final filterRecmdBookmarked = settingsStore.boolValue(
      'browsing.filterRecmdBookmarked',
      false,
    );
    final resumeFeed = settingsStore.boolValue(
      'browsing.rememberFeedProgress',
      true,
    );

    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.footprint_history_bookmarks_bookmarked_filter,
        subtitle: t
            .ptilo
            .aligned_with_the_original_ptilobrowsesettingspane_core_switches,
        child: VenireSettingsToggleList(
          toggles: [
            VenireSettingToggle(
              title: t.ptilo.record_browse_footprint_history,
              value: recordHistory,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.recordHistory', v),
            ),
            VenireSettingToggle(
              title: t.ptilo.bookmark_artworks_privately_by_default,
              value: privateBookmark,
              onChanged: (v) =>
                  settingsStore.setValue('bookmark.privateByDefault', v),
            ),
            VenireSettingToggle(
              title: t.ptilo.hide_bookmarked_artworks_in_rankings,
              value: filterRankBookmarked,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.filterRankBookmarked', v),
            ),
            VenireSettingToggle(
              title:
                  t.ptilo.hide_bookmarked_artworks_in_the_recommendation_feed,
              value: filterRecmdBookmarked,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.filterRecmdBookmarked', v),
            ),
            VenireSettingToggle(
              title: t
                  .ptilo
                  .remember_waterfall_browse_progress_and_checkpoint_relay,
              value: resumeFeed,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.rememberFeedProgress', v),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildQuickReviewPane(BuildContext context) {
    final batchSize = settingsStore.intValue('quickReview.batchSize', 20);
    final autoAdvance = settingsStore.boolValue(
      'ptiloExtensions.completeBatchAdvances',
      true,
    );
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.quick_review_batch_read_flow_control,
        subtitle: t
            .ptilo
            .sync_controls_for_quick_review_batch_size_and_auto_advance_policy,
        child: Column(
          children: [
            Row(
              children: [
                Text(t.ptilo.artworks_per_batch),
                Expanded(
                  child: M3ESlider(
                    value: batchSize.toDouble().clamp(5, 60),
                    min: 5,
                    max: 60,
                    divisions: 11,
                    onChanged: (v) => settingsStore.setValue(
                      'quickReview.batchSize',
                      v.round(),
                    ),
                  ),
                ),
                Text(t.ptilo.batchsize_images(ph1: batchSize)),
              ],
            ),
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                t
                    .ptilo
                    .auto_advance_to_the_next_batch_after_the_current_one_completes,
              ),
              value: autoAdvance,
              onChanged: (v) => settingsStore.setValue(
                'ptiloExtensions.completeBatchAdvances',
                v,
              ),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildStackReviewPane(BuildContext context) {
    final enabled = settingsStore.boolValue(
      'ptiloExtensions.quickReviewUseStackMode',
      true,
    );
    final switchThreshold = settingsStore.doubleValue(
      'stackReview.switchThresholdFraction',
      0.22,
    );
    final expandThreshold = settingsStore.doubleValue(
      'stackReview.expandThresholdFraction',
      0.38,
    );
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.card_stack_spatial_review_engine_stackreviewengine,
        subtitle: t
            .ptilo
            .critically_damped_spring_dampingratio_1_0_and_dual_threshold_expand_tuning,
        child: Column(
          children: [
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(t.ptilo.enable_card_stack_spatial_review_mode),
              value: enabled,
              onChanged: (v) => settingsStore.setValue(
                'ptiloExtensions.quickReviewUseStackMode',
                v,
              ),
            ),
            Row(
              children: [
                Text(t.ptilo.card_switch_threshold),
                Expanded(
                  child: M3ESlider(
                    value: switchThreshold.clamp(0.10, 0.45),
                    min: 0.10,
                    max: 0.45,
                    divisions: 7,
                    onChanged: (v) => settingsStore.setValue(
                      'stackReview.switchThresholdFraction',
                      v,
                    ),
                  ),
                ),
                Text('${(switchThreshold * 100).round()}%'),
              ],
            ),
            Row(
              children: [
                Text(t.ptilo.stack_expand_threshold),
                Expanded(
                  child: M3ESlider(
                    value: expandThreshold.clamp(0.25, 0.60),
                    min: 0.25,
                    max: 0.60,
                    divisions: 7,
                    onChanged: (v) => settingsStore.setValue(
                      'stackReview.expandThresholdFraction',
                      v,
                    ),
                  ),
                ),
                Text('${(expandThreshold * 100).round()}%'),
              ],
            ),
          ],
        ),
      ),
      const PtiloStackReviewPlaygroundPane(),
    ];
  }
}
