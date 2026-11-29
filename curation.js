const curatedDrives = ['daylight', 'c4_first', 'night', 'open_04', 'night_complex'];
window.RECAM_CURATED = {
  order: curatedDrives,
  heroes: Object.fromEntries(curatedDrives.map(key => [key,
    Object.fromEntries(['desktop', 'portrait'].map(tier => {
      const base = 'media/walls/' + key + '-' + tier;
      return [tier, { video: base + '.mp4?v=hq2', poster: base + '.jpg' }];
    }))
  ]))
};
