export const StateFacade = {
  dispatchJson: async () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  snapshotJson: () => JSON.stringify({ revision: 1, data: {} }),
  subscribe: () => () => {},
  feedDensitySnapshot: () => JSON.stringify({ revision: 1, data: { grid_spacing_dp: 10, corner_radius_dp: 16, masonry_min_width_dp: 210, density_offset: 0, aspect_mode: "masonry", info_style: "overlay", card_show_tags: true, masonry_multi_image_carousel: true } }),
};
