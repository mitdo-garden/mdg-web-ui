/** Colours of the 3D garden by day and night, and what each season changes. */
const DAY_LOOK = {
  sky: '#a9d8ec', grass: '#7fb765', rim: '#6aa352', soil: '#5a3a24', stone: ['#b8b1a2', '#a29c8f', '#cbc2b1', '#8f9484', '#b3a48c'], shrub: ['#2f6b3c', '#3f7f43', '#4f9349', '#2a5f45', '#679f4a'], fern: ['#3b8247', '#58a04f'], petal: ['#fff6e0', '#f7d9e6', '#ffe9a3'], blade: ['#5d9a48', '#8cc268'], path: '#e2cfa0', trunk: '#6d4a2c', bark: '#e9e4d6',
  oak: ['#2f6a3a', '#6fa94c'], birch: ['#5f9a45', '#b3cf66'], pine: ['#1f5140', '#4a8a5c'], poplar: ['#3a7440', '#86b558'], blossom: ['#d98aa6', '#fbdde6'], wild: ['#fff8ea', '#f3c94b', '#c79be0', '#ef8f7a'],
  log: ['#a87445', '#96643a', '#b5824f', '#8a5a34'], logDark: '#5b3b24', plank: ['#b98d5c', '#a87c4e'], trim: '#d9b98a', door: ['#4d7d5b', '#5a8c67'], shingle: ['#8a6547', '#7a573c', '#97724f', '#6f5038'], moss: ['#7f9a4d', '#6b8a48'],
  smoke: '#ffffff', cloud: '#ffffff', fur: ['#a98463', '#f3e9da'], wings: ['#f6a13c', '#fff3c4', '#7fb4ea', '#ee86a8', '#c9a1ee'], bird: '#f7f5ef',
  pane: '#ffe3a1', glow: 0.25, sun: '#fff0cf', sunPower: 2.6, sky2: '#dff3ff', ground2: '#7d9a5c', fill: 1.5, plate: '#f9fdf3', ink: '#1d3522', thirst: '#1f6ba8', empty: '#d3e0c6',
}
const NIGHT_LOOK = {
  sky: '#14233f', grass: '#27493a', rim: '#1d3a2e', soil: '#3f2a1c', stone: ['#6f7a80', '#5d686d', '#808a8c', '#536260', '#747468'], shrub: ['#1f5040', '#2a604a', '#357055', '#1d4a48', '#447a58'], fern: ['#2b6650', '#3f8062'], petal: ['#d9e4ff', '#cdbff0', '#ffe9a3'], blade: ['#2f5f49', '#3f7657'], path: '#6d664f', trunk: '#3a2a1d', bark: '#8f9a9c',
  oak: ['#163a30', '#33604a'], birch: ['#264f3e', '#577f5c'], pine: ['#112f2c', '#275244'], poplar: ['#1b4236', '#3f6b50'], blossom: ['#5a4664', '#a88bb0'], wild: ['#c9d4ea', '#c9b46a', '#8f7fc0', '#a97a84'],
  log: ['#5f4634', '#553d2d', '#694f3a', '#4c3728'], logDark: '#2c2019', plank: ['#6b5340', '#5e4836'], trim: '#8a765c', door: ['#2f5447', '#386151'], shingle: ['#46382f', '#3d3029', '#504036', '#382c26'], moss: ['#3f5a3c', '#365036'],
  smoke: '#b9c6da', cloud: '#5a6f9c', fur: ['#6b6156', '#b9b8b4'], wings: ['#ffffff'], bird: '#ffffff',
  pane: '#ffc860', glow: 1.1, sun: '#b9ceff', sunPower: 2.3, sky2: '#4a6596', ground2: '#2c4438', fill: 2.4, plate: '#17302a', ink: '#edf5e2', thirst: '#7cc0f2', empty: '#406b5e',
}

// Bed names and plant labels need a dark plate where the ground is white.
const ON_SNOW = { plate: '#21433a', ink: '#f3f8ee', thirst: '#9fd2f7', empty: '#4b7265' }

const SEASON_LOOKS = {
  spring: { day: {}, night: {} },
  summer: {
    day: {
      sky: '#86cdf0', grass: '#8cc063', rim: '#5d9c4a', shrub: ['#2f7040', '#43874a', '#5b9c4c', '#2b6a50', '#76ad52'], fern: ['#3a8a4a', '#67ab55'], blade: ['#5c9c45', '#b5cf69'], petal: ['#ffffff', '#ff8fb0', '#8fb4ff'], path: '#ecdcb4',
      oak: ['#2a6b3c', '#84b94f'], birch: ['#579a48', '#bcd869'], pine: ['#1d5a48', '#4d9a68'], poplar: ['#36783f', '#93c25a'], blossom: ['#2f7a40', '#8cc257'], myrtle: ['#b8386f', '#f78fb8'], fruit: '#ff9a2e',
      wild: ['#ffcf33', '#ff6f59', '#ffffff', '#6f9bf0'], lavender: ['#7a5cc4', '#a68be6'], water: '#58bcd6', shallow: '#8fd8e2', cloth: ['#e8554e', '#fff6ea'],
      sun: '#fff0c4', sunPower: 2.7, sky2: '#e4f6ff', ground2: '#93b56c', fill: 1.6,
    },
    night: { blossom: ['#1d4030', '#41704a'], myrtle: ['#5f2b50', '#a25f8c'], fruit: '#b9793a', wild: ['#d9b957', '#a85f5a', '#c9d4ea', '#6d83c4'], lavender: ['#4b4088', '#7468b0'], water: '#2f5f86', shallow: '#3f7698', cloth: ['#8a3f45', '#a9a8a8'] },
  },
  autumn: {
    day: {
      sky: '#cfe0e4', grass: '#84b26c', patch: '#94a95c', rim: '#c39a55', shrub: ['#3f6f45', '#5d8c4c', '#8f4a42', '#4b7a48', '#b09a4a'], fern: ['#6f9550', '#a8a04f'], blade: ['#7f9d52', '#c4bd76'], petal: ['#c9483a', '#ffe3a8', '#e08a4a'], path: '#dccaa4',
      oak: ['#a3242a', '#ec5a3c'], turning: ['#c98a22', '#f8d050'], birch: ['#cf9a26', '#ffe070'], pine: ['#28584a', '#5a8f68'], poplar: ['#c98f22', '#fbd24e'], blossom: ['#9c1f2c', '#e8483e'], maple: ['#9a1822', '#f2503a'],
      falling: ['#ffd23c', '#f9c02c', '#ffe06a', '#f5b024', '#ffd23c', '#ffe06a', '#f08a2c', '#e2452f'], wild: ['#c25a44', '#b98d5c', '#e6b65c', '#94583a'],
      litter: ['#f4c338', '#ffdb5e', '#e8a92c', '#f7cc48', '#c98a34'], redLitter: ['#d63c2e', '#b92a2a', '#ee6a40'], pumpkin: ['#e58a35', '#cf6f28'], hay: ['#dcb968', '#c29a4a'], moss: ['#a8864a', '#8f9450'], bird: '#6a5a4e', cloud: '#fffaf2',
      sun: '#ffeccb', sunPower: 2.55, sky2: '#f0f3ee', ground2: '#a39a68', fill: 1.6,
    },
    night: {
      sky: '#19223b', grass: '#2f4a3a', patch: '#3a4a36', rim: '#4a3d2a', shrub: ['#274838', '#35553d', '#54323a', '#2c4c38', '#54502f'], fern: ['#5a4a30', '#465036'], blade: ['#47553a', '#5f6044'], petal: ['#a8503f', '#c9a86a', '#8f5a3d'],
      oak: ['#4d1b28', '#9a403c'], turning: ['#5f4a22', '#a88c42'], birch: ['#664f22', '#b39a4c'], pine: ['#14302b', '#2c5344'], poplar: ['#5c4620', '#a5873e'], blossom: ['#491a2a', '#94393e'], maple: ['#4d1626', '#a83c3c'],
      falling: ['#d9b04a', '#c99c3c', '#e0c066', '#c99c3c', '#b8703a', '#a84a3c'], wild: ['#8a4038', '#7a6348', '#9a7f48', '#62402f'],
      litter: ['#8f7636', '#9c8544', '#836632', '#93793a', '#6f5530'], redLitter: ['#7c3034', '#692830', '#8a463c'], pumpkin: ['#9a5a2c', '#854a24'], hay: ['#7f6d44', '#6b5a36'], ground2: '#3f4230',
    },
  },
  winter: {
    day: {
      sky: '#c3d9e8', grass: '#e6eef4', rim: '#cddce8', soil: '#5f473a', shrub: ['#4d7a6a', '#dfeaf0', '#5f8a78', '#c8dae4', '#87a99c'], fern: ['#6f978a', '#d3e2e8'], blade: ['#b4b893', '#dfe6e4'], petal: ['#c8383a', '#ffffff', '#b32f35'], path: '#b3b5b8', stone: ['#c9d2d9', '#aab4bc', '#e1e8ed', '#98a3aa', '#bcc3c6'],
      pine: ['#24594a', '#f4f9fc'], wild: ['#c8383a', '#ffffff', '#d9584f', '#f4f9fc'], snow: '#f8fbfe', trunk: '#5d4636', bark: '#d8d5cc',
      shingle: ['#f4f9fc', '#e6eff5', '#fbfdff', '#dbe7ef'], moss: ['#8a6547', '#7a573c'], door: ['#a23b37', '#b34842'], bird: '#4a4f5a', fur: ['#c9c2ba', '#ffffff'], cloud: '#eef4f9', flake: '#ffffff',
      sun: '#fff1dc', sunPower: 2.6, sky2: '#e6f1fa', ground2: '#c3d1de', fill: 1.75, glow: 0.45, ...ON_SNOW,
    },
    night: {
      sky: '#16223f', grass: '#66728a', rim: '#525e78', soil: '#33272a', shrub: ['#2b4f55', '#7c899e', '#35606a', '#6c7a90', '#46687a'], fern: ['#3f6070', '#6a80a0'], blade: ['#5f6b70', '#7a8aa0'], petal: ['#9a3f4c', '#b9c9e4', '#83343f'], path: '#4d5668',
      pine: ['#17393c', '#8ba3c6'], wild: ['#9a3f4c', '#b9c9e4', '#a5525a', '#a9bcda'], snow: '#93a9ca', trunk: '#33282a',
      shingle: ['#8198ba', '#748bad', '#8ba1c2', '#6b81a2'], moss: ['#46382f', '#3d3029'], door: ['#6e2f35', '#7c393d'], fur: ['#8b93a5', '#c3cde0'], flake: '#cfdcf2', ground2: '#3f5272', fill: 2, ...ON_SNOW,
    },
  },
}

export function lookFor(season, dark) {
  return { ...(dark ? NIGHT_LOOK : DAY_LOOK), ...(SEASON_LOOKS[season] || SEASON_LOOKS.spring)[dark ? 'night' : 'day'], season }
}
