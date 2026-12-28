// File stems from public/images, in viewing order. The sizes preserve the
// camera framing when arranging images of different formats in one row.
export const photos = [
  { id: 'alberta-clouds', title: 'Canadian Rockies', series: 'alberta', width: 1072, height: 561, alt: 'Clouds crossing a snow-covered summit in the Alberta Rockies' },
  { id: 'aurora-lake', title: 'Northern Lights', series: 'night', width: 1080, height: 718, alt: 'Green northern lights reflected in a still lake under a purple sky' },
  { id: 'regina-35', title: 'Number 35', series: 'regina', width: 1080, height: 718, alt: 'A driver sitting on a dark green roadster with white racing stripes at a Regina car meet' },
  { id: 'regina-blue', title: 'Blue Corvette', series: 'regina', width: 1080, height: 720, alt: 'A blue Corvette viewed head-on with its hood raised' },
  { id: 'aurora-stars', title: 'Starlight', series: 'night', width: 851, height: 1134, alt: 'Stars above a curtain of violet and green light' },
  { id: 'alberta-mist', title: 'In the Mist', series: 'alberta', width: 1081, height: 571, alt: 'A dark mountain ridge emerging through a small break in the clouds' },
  { id: 'sun-glitter', title: 'Sun Glitter', series: 'water', width: 1080, height: 1920, alt: 'Blue waves catching the last glints of light' },
  { id: 'regina-black', title: 'Under the Hood', series: 'regina', width: 1080, height: 718, alt: 'A black classic coupe against a clear blue prairie sky' },
  { id: 'alberta-pines', title: 'Treeline', series: 'alberta', width: 1081, height: 571, alt: 'An Alberta mountain rising above a stand of evergreens' },
  { id: 'alberta-rooftop', title: 'Cloud Cover', series: 'alberta', width: 1081, height: 571, alt: 'A slanting roof and a glimpse of a peak beneath heavy clouds' },
  { id: 'aurora-horizon', title: 'Horizon', series: 'night', width: 1080, height: 1440, alt: 'A brilliant green band of aurora along a dark horizon' },
  { id: 'regina-pink', title: 'Pink Wheels', series: 'regina', width: 1080, height: 718, alt: 'A turquoise convertible with pink wheels by a pastry stand in Regina' },
  { id: 'milky-way', title: 'Milky Way', series: 'night', width: 1080, height: 718, alt: 'A dense band of stars across the night sky' },
  { id: 'alberta-ridge', title: 'Ridgeline', series: 'alberta', width: 1081, height: 571, alt: 'Streaks of snow on a dark mountain ridge under an overcast sky' },
  { id: 'alberta-bear', title: 'Forest Edge', series: 'alberta', width: 1080, height: 570, alt: 'A black bear looking out from the forest in Alberta' },
]

export const collections = {
  All: photos,
  Landscapes: photos.filter(p => p.series === 'alberta' || p.series === 'water'),
  'Night sky': photos.filter(p => p.series === 'night'),
  Automotive: photos.filter(p => p.series === 'regina'),
}

export const findPhoto = id => photos.find(photo => photo.id === id)
export const imageSource = photo => window.portfolioPhotos?.[photo.id] || '/images/' + photo.id + '.jpg'
export const featured = [
  'aurora-lake', 'regina-35', 'alberta-clouds', 'sun-glitter', 'regina-pink', 'alberta-pines', 'regina-blue'
].map(findPhoto)
export const covers = {
  Landscapes: ['alberta-clouds', 'sun-glitter', 'alberta-pines'],
  Automotive: ['regina-35', 'regina-blue', 'regina-pink'],
}
