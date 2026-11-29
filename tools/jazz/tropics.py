# The tropics: seven island styles for the band, beside its eight kinds of Vegas jazz (setlist.py). The theme is
# arranged in all of them (theme.py). Each is a real tradition where jazz players and island music met:
#   exotica    1950s tiki-lounge jazz (Honolulu and Hollywood): vibraphone over a marimba's beguine, bongos, claves,
#              a guiro, bird calls and wind chimes. The nearest thing there is to "paradise jazz".
#   calypso    Trinidad: steel pans over a strummed guitar, the tresillo in the bass, a steel band's engine room
#   reggae     Jamaica: the skank on every offbeat, an organ bubble, a one-drop, a heavy unhurried bass
#   hawaiian   hapa haole swing: a Hawaiian steel guitar that slides into its notes, a ukulele's strum, brushes
#   mambo      Havana by way of New York: a piano montuno, the bass tumbao, cascara, clave and congas, a brass section
#   samba      Rio: a fast batucada (surdo, tamborim, agogo, ganza, a whistle) under piano and nylon guitar
#   steelpan   a steel band and nothing else: tenor pan and double seconds over strumming pans and a bass pan, no drums
# The rhythm section parts are in engine.py (comp, bass and drums styles of these names).
from setlist import G, SOLO, LEAN, BUTTON, PIANO, VIBES, ORGAN, PERC_ORGAN, NYLON, CLEAN_GTR, TRUMPET, TROMBONE, FLUTE, STANDARD_KIT, BRUSH_KIT, SLOW_STRINGS

MARIMBA, STEEL_PANS, UKULELE, HAWAIIAN = 12, 114, 24, 26  # (the last two are GS variations: bank 8)
BIRDS, SEASHORE, WINDCHIME = 123, 122, 124               # (wind chimes: bank 5)
# voices: (program, name, lowest, highest[, bank])
MAR, PAN = (MARIMBA, 'marimba', 55, 84), (STEEL_PANS, 'steel pans', 60, 86)
SECONDS = (STEEL_PANS, 'double seconds', 55, 79)
HAW, TBN = (HAWAIIAN, 'Hawaiian steel guitar', 55, 81, 8), (TROMBONE, 'trombone', 46, 67)
ROLLS = {MARIMBA, STEEL_PANS}  # struck bars and pans roll a long note (the hands keep it ringing)

# fill: the drums that run into the next section (the run, its last two notes); soft: no crashes, light hits
TROPICS = {
    'exotica': dict(era='1950s exotica', swing=.5, feel='latin', comp=('marimba', MARIMBA, 'beguine'), bass='bossa', drums=('tiki', STANDARD_KIT, 'tiki'),
                    soft=True, birds=True, fill=(60, (61, 64)), pad=(SLOW_STRINGS, 24)),
    'calypso': dict(era='Trinidad calypso', swing=.5, feel='latin', comp=('gtr', NYLON, 'calypso'), bass='calypso', drums=('calypso', STANDARD_KIT, 'calypso'), fill=(65, (66, 66))),
    'reggae': dict(era='Jamaican reggae', swing=.56, feel='latin', comp=('piano', PIANO, 'skank'), comp2=('organ', PERC_ORGAN, 'bubble'), bass='onedrop', drums=('onedrop', STANDARD_KIT, 'onedrop'), fill=(65, (66, 38))),
    'hawaiian': dict(era='Hawaiian hapa haole swing', swing=.62, feel='swing', comp=('uke', UKULELE, 'ukulele', 8), bass='two', drums=('brush', BRUSH_KIT, 'brush'), slide=True),
    'mambo': dict(era='1950s mambo', swing=.5, feel='latin', comp=('piano', PIANO, 'montuno'), bass='tumbao', drums=('mambo', STANDARD_KIT, 'mambo'), section=True, fill=(65, (66, 66))),
    'samba': dict(era='Rio samba', swing=.5, feel='latin', comp=('gtr', NYLON, 'partido'), bass='bossa', drums=('samba', STANDARD_KIT, 'samba'), fill=(38, (38, 38))),
    # pans: every part is a steel pan (the bass an octave up, where a bass pan sits) and the drums are left out
    'steelpan': dict(era='Trinidad steel band', swing=.5, feel='latin', comp=('pans', STEEL_PANS, 'calypso'), bass='calypso', drums=('calypso', STANDARD_KIT, 'calypso'), pans=True, soft=True),
}
G.update(TROPICS)
SOLO.update({'exotica': .4, 'calypso': .5, 'reggae': .4, 'hawaiian': .45, 'mambo': .58, 'samba': .6, 'steelpan': .45})
LEAN.update({'exotica': 8, 'calypso': 2, 'reggae': 14, 'hawaiian': 12, 'mambo': -2, 'samba': -3, 'steelpan': 6})
BUTTON.update({'calypso', 'reggae', 'mambo', 'samba'})
