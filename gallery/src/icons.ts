/** Icons with a shape on every system: those of packages/tokens/scripts/make-icon-font.py that an app may want. */
export const iconGroups: Array<[title: string, icons: Array<[name: string, code: number]>]> = [
  ['Commands', [
    ['Add', 0xe710], ['Cancel', 0xe711], ['Accept', 0xe8fb], ['Edit', 0xe70f], ['Delete', 0xe74d], ['Save', 0xe74e],
    ['Copy', 0xe8c8], ['Cut', 0xe8c6], ['Paste', 0xe77f], ['Refresh', 0xe72c], ['Sync', 0xe895], ['Share', 0xe72d],
    ['Link', 0xe71b], ['More', 0xe712], ['Search', 0xe721], ['Settings', 0xe713], ['Clear', 0xe894],
  ]],
  ['Navigation', [
    ['GlobalNavButton', 0xe700], ['Home', 0xe80f], ['List', 0xea37], ['GridView', 0xf0e2], ['ViewAll', 0xe8a9],
    ['ChevronUp', 0xe70e], ['ChevronDown', 0xe70d], ['Switch', 0xe8ab],
  ]],
  ['Files', [
    ['Folder', 0xe8b7], ['Document', 0xe8a5], ['Package', 0xe7b8],
  ]],
  ['Status', [
    ['Info', 0xe946], ['Important', 0xe8c9], ['StatusCircleCheckmark', 0xf13e], ['CheckMark', 0xe73e],
    ['Lightbulb', 0xea80], ['FavoriteStar', 0xe734], ['FavoriteStarFill', 0xe735], ['Lock', 0xe72e],
    ['Diagnostic', 0xe9d9],
  ]],
  ['People and messages', [
    ['Contact', 0xe77b], ['Mail', 0xe715], ['Message', 0xe8bd], ['Comment', 0xe90a],
  ]],
  ['Time', [
    ['Calendar', 0xe787], ['CalendarDay', 0xe8bf], ['Recent', 0xe823],
  ]],
  ['Money, work and home', [
    ['Calculator', 0xe8ef],
  ]],
  ['Charts', [
    ['AreaChart', 0xe9d2],
  ]],
  ['Media', [
    ['Play', 0xe768], ['Pause', 0xe769],
  ]],
  ['Looks and text', [
    ['Personalize', 0xe771], ['Color', 0xe790], ['Brightness', 0xe706], ['QuietHours', 0xe708], ['Font', 0xe8d2],
    ['Bold', 0xe8dd], ['Italic', 0xe8db], ['Underline', 0xe8dc],
  ]],
  ['Devices and places', [
    ['Globe', 0xe774],
  ]],
];

export const icons = iconGroups.flatMap(([, list]) => list);
