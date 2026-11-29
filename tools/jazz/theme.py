# The game's themes: two tunes, written by hand, each played by the band in every one of its fifteen styles (eight
# kinds of Vegas jazz, setlist.py; seven from the tropics, tropics.py) and each again on 8-bit chips. The title screen
# plays them: a different style opens the game each time, and when one version ends the next style takes the same tune
# up (js/ui/music.js, THEME in js/content/theme.js).
#
#   python3 tools/jazz/theme.py                  # every tune in every style, band and chip, and js/content/theme.js
#   python3 tools/jazz/theme.py lagoon           # only this tune
#   python3 tools/jazz/theme.py exotica mambo    # only these styles (of both tunes)
#
# "Rolling Paradise" (rolling) is the jazz tune: a 32-bar AABA in C (moved to each style's key). Its hook is the first
# bar: a three-note pickup up to the 3rd, a stop, then three notes back down ("da da da DAT ... da da DAAT"), answered
# a bar later by the blue note sliding into the next chord's 3rd; the second phrase is the same shape a step up. The
# bridge runs round the cycle of fifths (E7 A7 D7 G7), a bar of call and a bar of answer on each, and stops dead on the
# G7 for the pickup back.
#
# "Lucky Lagoon" (lagoon) is the island tune: a calypso, also a 32-bar AABA in C, over the three chords a steel band
# plays (C, F, G7, with a D7 to lift the bridge). Its hook is the tresillo, the 3+3+2 that every island rhythm here
# is built on: two notes up to the 3rd, then "E . . G . . E ." across the bar, and a tumble down the scale to answer.
# The bridge holds one long note a bar and answers it with the tresillo.
#
# How a tune is arranged, so it lands as a theme and not as one more tune in the set:
#   - an intro where the answering voice calls the hook over a turnaround, the band coming in on a crash
#   - the head: the lead alone the first time; the second voice under its long notes the second time; the two
#     trading the bridge bar for bar; the whole of the last eight in harmony (a piano lead doubles itself in octaves;
#     a marimba or steel pans roll their long notes)
#   - breaks: the band stops on beat one of the last bar of the second and last eights and of the bridge, and the
#     drums fill into what comes next (timbales, bongos or a samba whistle in the tropics; a bird call in exotica);
#     a band with a brass section (the big band, the mambo) kicks into every fourth bar
#   - where the style has the time for it, improvised choruses built on the hook (story.py), the brass section's as
#     a shout chorus: the tune itself in four-part harmony
#   - the bridge and last eight again, a tag (the last two bars once more), and an ending in stop time: two hits on
#     the tune's accents and a last chord (a short hit and a stinger, or in the gentler styles a ritard)
import os, sys, json, random
from multiprocessing import Pool
from engine import Band, tones
import story
from story import Story, Motif, transpose, strong_pcs
from setlist import (G, SOLO, LEAN, BUTTON, voicing, UPRIGHT, FINGER, FRETLESS, TRUMPET, TROMBONE, JAZZ_GTR, BRUSH_KIT,
                     VIB, PNO, GTR, CGTR, RHO, MTPT, TEN, FLU, SOP, TPT)
from tropics import TROPICS, STEEL_PANS, SECONDS, MAR, PAN, HAW, TBN, ROLLS, BIRDS, SEASHORE, WINDCHIME
from loops import pitch

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

# ---------- the tunes, in C ----------
_HOOK = ('E5:1 r:.5 E5:.5 D5:.5 C5:1 A4:.5 | C5:.5 C#5:2 r:.5 A4:.5 C#5:.5 | F5:1 r:.5 F5:.5 E5:.5 D5:1 A4:.5 | D5:.5 B4:2 r:.5 G4:.5 B4:.5 | '
         'E5:.5 G5:.5 C6:1.5 Bb5:.5 G5:.5 E5:.5 | A5:1.5 F5:.5 Ab5:1.5 F5:.5 | ')
_CLOSE = 'F5:.5 A5:.5 r:.5 G5:1 r:.5 B4:.5 D5:.5 | '  # the last two bars' first: down to the cadence
ROLLING = dict(
    title='Rolling Paradise', file='theme',
    chart={'I': 'C6 A7 | Dm7 G7 | C6 A7 | Dm7 G7',
           'A1': 'C6 | A7 | Dm7 | G7 | C6 C7 | F6 Fm6 | C6 A7 | Dm7 G7',
           'A2': 'C6 | A7 | Dm7 | G7 | C6 C7 | F6 Fm6 | Dm7 G7 | C6',
           'B': 'E7 | E7 | A7 | A7 | D7 | D7 | G7 | G7', 'T': 'Dm7 G7 | C6', 'Z': 'Dm7 G7 | C6'},
    pickup='r:2.5 G4:.5 A4:.5 C5:.5',  # the last bar before the tune starts
    bpick='r:2.5 E5:.5 F#5:.5 G#5:.5',  # and before the bridge, when it comes back after the choruses
    tune={'A1': _HOOK + 'G5:1 E5:.5 C5:.5 C#5:.5 E5:.5 A5:1 | F5:.5 D5:.5 A4:.5 r:1 G4:.5 A4:.5 C5:.5',  # round again
          'A2': _HOOK + _CLOSE + 'C5:1 r:1.5 E5:.5 F#5:.5 G#5:.5',  # home, and the pickup up into the bridge
          'B': ('B5:1.5 G#5:.5 E5:1 D5:.5 E5:.5 | G#5:.5 B5:.5 D6:2 r:.5 C#6:.5 | A5:1.5 E5:.5 C#5:1 B4:.5 C#5:.5 | C#5:.5 E5:.5 G5:2 r:.5 F#5:.5 | '
                'A5:1.5 F#5:.5 D5:1 C5:.5 D5:.5 | F#5:.5 A5:.5 C6:2 r:.5 B5:.5 | D6:1 B5:.5 G5:.5 F5:1 D5:.5 B4:.5 | D5:1 r:1.5 G4:.5 A4:.5 C5:.5'),
          'A3': _HOOK + _CLOSE + 'C5:1 r:3', 'T': _CLOSE + 'C5:1 r:3', 'Z': _CLOSE + 'r:4'},
    # the answering voice's call in the intro: the hook's bar, and a tail
    call='E5:1 r:.5 E5:.5 D5:.5 C5:1 A4:.5 | D5:1.5 B4:.5 r:2 | E5:1 r:.5 E5:.5 D5:.5 C5:1 A4:.5 | D5:1 B4:1 r:2',
    # the hook as a motif, for the improvised choruses to open on, develop and come home to
    motif=Motif([(-1.5, .5, 0), (-1, .5, 0), (-.5, .5, 0), (0, 1, 1), (1.5, .5, 0), (2, .5, 0), (2.5, 1, 1), (3.5, .5, 0), (4, .5, 0), (4.5, 2, 1)],
                [0, 1, 2, 2, 0, -1, -1, -2, 2, 0]))
_ISLE = ('E5:1.5 G5:1.5 E5:1 | A5:1.5 G5:.5 F5:1 D5:.5 C5:.5 | E5:1.5 G5:1.5 E5:1 | D5:1.5 B4:.5 r:1 G4:.5 B4:.5 | '
         'C5:.5 E5:.5 G5:.5 C6:1.5 A5:1 | A5:1.5 F5:.5 A5:1 C6:1 | ')
_SHORE = 'D6:1 A5:.5 F5:.5 B5:.5 G5:.5 F5:.5 D5:.5 | '  # down the ii and the V to the cadence
LAGOON = dict(
    title='Lucky Lagoon', file='lagoon',
    chart={'I': 'C6 | G7 | C6 | G7',
           'A1': 'C6 | F6 | C6 | G7 | C6 | F6 | Dm7 G7 | C6',
           'A2': 'C6 | F6 | C6 | G7 | C6 | F6 | Dm7 G7 | C6 C7',
           'A3': 'C6 | F6 | C6 | G7 | C6 | F6 | Dm7 G7 | C6',
           'B': 'F6 | F6 | C6 | C6 | D7 | D7 | G7 | G7', 'T': 'Dm7 G7 | C6', 'Z': 'Dm7 G7 | C6'},
    pickup='r:3 G4:.5 C5:.5', bpick='r:2.5 C5:.5 E5:.5 G5:.5',
    tune={'A1': _ISLE + _SHORE + 'E5:1.5 C5:1 r:.5 G4:.5 C5:.5',
          'A2': _ISLE + _SHORE + 'C5:2 r:.5 C5:.5 E5:.5 G5:.5',
          'B': ('A5:2 r:.5 A5:.5 G5:.5 F5:.5 | A5:1.5 C6:1.5 A5:1 | G5:2 r:.5 G5:.5 E5:.5 D5:.5 | E5:1.5 G5:1.5 E5:1 | '
                'F#5:2 r:.5 F#5:.5 A5:.5 C6:.5 | D6:1.5 C6:1.5 A5:1 | B5:1 G5:.5 D5:.5 F5:1 D5:.5 B4:.5 | D5:1 r:2 G4:.5 C5:.5'),
          'A3': _ISLE + _SHORE + 'E5:1.5 C5:1.5 r:1', 'T': _SHORE + 'E5:1.5 C5:1.5 r:1', 'Z': _SHORE + 'r:4'},
    call='E5:1.5 G5:1.5 E5:1 | D5:1.5 B4:.5 r:2 | E5:1.5 G5:1.5 E5:1 | D5:1 B4:1 r:2',
    motif=Motif([(-1, .5, 0), (-.5, .5, 0), (0, 1.5, 1), (1.5, 1.5, 1), (3, 1, 0), (4, 1.5, 1), (5.5, .5, 0), (6, 1, 1), (7, .5, 0), (7.5, .5, 0)],
                [0, 3, 2, 2, -2, 3, -1, -1, -2, -1]))
TUNES = {'rolling': ROLLING, 'lagoon': LAGOON}

# ---------- the fifteen versions of each: (style, semitones up from C, tempo, lead, answer, the sections after the head) ----------
# 'S' a chorus improvised by the lead, 's' by the answer, '!' the brass section's shout chorus; then what of the tune comes back
STYLES = [
    ('swing', -2, 152, PNO, MTPT, ['S', 's', 'B', 'A3']),
    ('bossa', -3, 132, VIB, FLU, ['S', 'B', 'A3']),
    ('bigband', 0, 176, PNO, (TRUMPET, 'trumpets', 60, 80), ['S', '!', 'B', 'A3']),
    ('ballad', -9, 72, GTR, TEN, []),
    ('funk', -8, 108, RHO, TPT, ['S', 'A3']),
    ('jump', -4, 160, PNO, TEN, ['S', 's', 'B', 'A3']),
    ('smooth', -5, 104, CGTR, SOP, ['S', 'A3']),
    ('organ', -7, 132, VIB, GTR, ['S', 'A3']),
    ('exotica', -4, 112, VIB, FLU, ['S', 'A3']),
    ('calypso', 0, 126, PAN, MAR, ['S', 'B', 'A3']),
    ('reggae', -3, 96, CGTR, TBN, ['S', 'A3']),
    ('hawaiian', -7, 104, HAW, VIB, ['S', 'A3']),
    ('mambo', -10, 172, MAR, (TRUMPET, 'trumpets', 60, 80), ['S', '!', 'B', 'A3']),
    ('samba', -2, 192, PNO, FLU, ['S', 's', 'B', 'A3']),
    ('steelpan', 0, 120, PAN, SECONDS, ['S', 'B', 'A3']),
]
FX = {6, 10, 15}  # the parts a chip has no voice for (birds, chimes, surf)


def parse(text):
    """'G4:1 r:.5 | ...' -> [(beat, length, pitch)], every bar checked to add up to four beats."""
    out = []
    for bar, cell in enumerate(text.split('|')):
        t = bar * 4
        for tok in cell.split():
            p, d = tok.split(':'); d = float(d)
            if p != 'r': out.append((t, d, pitch(p)))
            t += d
        assert abs(t - (bar + 1) * 4) < 1e-6, f'bar {bar + 1} adds up to {t - bar * 4} beats: {cell}'
    return out


def build(tune, genre, shift, bpm, lead, answer, after, rng):
    T = TUNES[tune]; CHART, TUNE, PICKUP, CALL = T['chart'], T['tune'], T['pickup'], T['call']
    g = G[genre]; key = shift % 12; b = Band(f"{T['title']} ({genre})", bpm, g['swing'], rng); b.mode = 'major'
    wind = lambda prog: 56 <= prog <= 79
    fam = lambda prog: prog // 8
    cname, cprog, cstyle = g['comp'][:3]; bank = lambda v, i: v[i] if len(v) > i else 0  # (a GS variation of a program: its bank)
    b.chan('lead', 0, lead[0], 96 if wind(lead[0]) else 104, 74, 40, bank=bank(lead, 4))
    b.chan('answer', 3, answer[0], 92 if wind(answer[0]) else 90, 48, 55, bank=bank(answer, 4))
    b.chan(cname, 1, cprog, 72 if fam(cprog) == 2 else 82, 56, 40, 70 if fam(cprog) == 2 else 20, bank=bank(g['comp'], 3))
    b.chan('bass', 2, STEEL_PANS if g.get('pans') else {'funk': FINGER, 'smooth': FRETLESS, 'onedrop': FINGER}.get(g['bass'], UPRIGHT), 110, 62, 25)
    dstyle, dkit, _ = g['drums']; b.chan('drums', 9, dkit, 96, 64, 35)
    comp2 = g['comp2'][0] if g.get('comp2') else None
    if comp2: b.chan(comp2, 4, g['comp2'][1], 66, 92, 30)
    if g.get('pad'): b.chan('pad', 5, g['pad'][0], 52, 64, 80)
    if g.get('birds'):  # exotica's jungle: bird calls, wind chimes and the surf (parts FX: left out of the chip version)
        b.chan('birds', 6, BIRDS, 62, 104, 90); b.chan('chimes', 10, WINDCHIME, 70, 30, 90, bank=5); b.chan('surf', 15, SEASHORE, 46, 64, 60)
    brass = ('brassA', 'brassA2', 'brassB', 'brassB2') if g.get('section') else ()
    if brass:
        b.chan('answer2', 7, answer[0], 84, 36, 55); b.chan('answer3', 11, answer[0], 78, 26, 55)
        b.chan('brassA', 8, TRUMPET, 92, 34, 55); b.chan('brassA2', 12, TRUMPET, 84, 44, 55); b.chan('brassB', 13, TROMBONE, 88, 90, 55); b.chan('brassB2', 14, TROMBONE, 82, 100, 55)
    lean = LEAN[genre]
    b.lean = {0: lean, 3: lean + 4, 7: lean + 6, 11: lean + 6, 1: lean // 3, 4: 0, 5: lean // 2, 2: -3 if g['bass'] == 'walk' else 0, 8: lean + 3, 12: lean + 4, 13: lean + 5, 14: lean + 6}
    rhythm = [cname, 'bass', 'drums'] + ([comp2] if comp2 else [])

    # ---- the form
    slow = genre == 'ballad'; button = genre in BUTTON or g['feel'] in ('swing', 'blues')
    order = ['I', 'A1', 'A2', 'B', 'A3'] + after + ['T', 'Z']
    last8 = CHART.get('A3', CHART['A2'])  # the eight that ends at home (the last of the head, and what the choruses are played over)
    text = {'I': ' | '.join(CHART['I'].split('|')[-2:]) if slow else CHART['I'], 'A1': CHART['A1'], 'A2': CHART['A2'], 'A3': last8, 'B': CHART['B'],
            'S': last8, 's': last8, '!': last8, 'T': CHART['T'], 'Z': CHART['Z']}
    segs = []
    for name in order: s0 = len(b.chart.bars); b.chart.add(transpose(text[name], key)); segs.append((s0, len(b.chart.bars) - s0, name))
    n = len(b.chart.bars); at = lambda name, k=0: [s for s in segs if s[2] == name][k]
    head0, tag0, z0 = segs[1][0], at('T')[0], at('Z')[0]
    solos = [s for s in segs if s[2] in ('S', 's', '!')]
    back0 = segs[5 + len(solos)][0]  # where the tune comes back after the choruses (or the tag, if it goes straight there)

    # ---- the rhythm section
    b.comp(cname, 0, z0, cstyle, 50, 70, 58)
    if comp2: b.comp(comp2, head0, z0, g['comp2'][2], vel=54)
    if g.get('pad'): b.comp('pad', head0, n, 'pad', 55, 72, g['pad'][1])
    bass = g['bass']; walk_from = at('B')[0] if bass == 'walk' and genre in ('swing', 'bigband') else head0
    if bass == 'walk': b.bass(0, walk_from, 'two'); b.bass(walk_from, z0, 'walk', vel=90)
    elif bass == 'two': b.bass(0, z0, 'two', lo=33, vel=84)
    elif g.get('pans'): b.bass(0, z0, bass, lo=36, hi=60, vel=92)
    else: b.bass(0, z0, bass, vel=92)
    tops = {s[0] for s in segs[1:]}
    b.drums(head0 if dstyle == 'brush' else 0, z0, dstyle, 78, fills={s - 1 for s in tops}, crash=({0} | {s[0] for s in segs if s[2] in ('A3', 'S', '!', 'T')}) if dstyle not in ('brush', 'bossa') and not g.get('soft') else set())

    # ---- the tune
    st = Story(b, g['feel'], key, rng); st.motif = T['motif']
    zc = b.chart.at((n - 1) * 4); st.home = tones(zc, (1, 3, 5))
    st.horn = {'lead': wind(lead[0]) or bool(g.get('slide')), 'answer': wind(answer[0]), 'brassA': True}  # (a steel guitar swells, slides and shakes as a horn does)
    st.bend = {'lead': 24 <= lead[0] <= 31 or wind(lead[0]), 'answer': 24 <= answer[0] <= 31 or wind(answer[0]), 'brassA': True}
    st.rng_lo = {'lead': lead[2] - 7, 'answer': answer[2] - 7}
    roll = .25 if bpm < 150 else .5
    octaves = lead[0] == PNO[0]  # a piano doubles its line an octave down when the whole band is in
    def fit(notes, lo, hi, up=shift):  # the octave that sits a line in a voice's range
        mid = sum(p for _, _, p in notes) / len(notes) + up
        return up + 12 * round(((lo + hi) / 2 - mid) / 12)
    def sing(voice, notes, t0, up, vel, harm=None, long=0, double=False):
        last = max(t for t, _, _ in notes)
        for t, du, p in notes:
            v = vel + (5 if du >= 1.5 else 0) - (6 if t % 1 and du <= .5 else 0)
            b.play(voice, t0 + t, du, p + up, v, horn=st.horn[voice], fall=t == last and du >= 1.5); st.mel.append((t0 + t, du, p + up))
            if harm and du >= long: st.harmony(harm, t0 + t, du, p + up, v - 12)
            if double: b.note(voice, t0 + t, du * .95, p + up - 12, v - 16)
            if du >= 1.5 and b.progs[b.chans[voice]] in ROLLS:  # a marimba or a steel pan rolls a long note
                k = roll
                while k < du - .1: b.note(voice, t0 + t + k, roll * .9, p + up, v - 22 + rng.randint(-5, 5)); k += roll
    up = fit(parse(TUNE['A1']), lead[2], lead[3]); ans_up = fit(parse(TUNE['B']), answer[2], answer[3])
    def tune(seg, full):  # a section of the tune; full: the whole band is in (the last eight, and every time it comes back)
        s0, _, name = seg; t0 = s0 * 4; notes = parse(TUNE[name]); vel = 98 if full else 92
        if name == 'B':  # the bridge is traded: the lead calls a bar, the answer takes the next (the lead keeps its own pickups)
            mine = [x for x in notes if (x[0] // 4) % 2 == 0 or x[0] // 4 >= 6 or x[0] % 4 >= 3.4]
            sing('lead', mine, t0, up, vel, harm='answer' if full else None, long=1, double=octaves and full)
            sing('answer', [x for x in notes if x not in mine], t0, ans_up, vel - 6)
        else: sing('lead', notes, t0, up, vel, harm=None if name == 'A1' else 'answer', long=0 if full or name in 'TZ' else 1, double=octaves and (full or name in 'TZ'))
    if not slow: sing('answer', parse(CALL), 0, fit(parse(CALL), answer[2], answer[3]), 86)
    sing('lead', parse(PICKUP), (head0 - 1) * 4, up, 92)
    for seg in segs[1:5]: tune(seg, seg[2] == 'A3')
    # ---- the choruses
    lo_hi = {'lead': lead[2:4], 'answer': answer[2:4]}
    for seg in solos:
        if seg[2] == 'S': st.solo('lead', seg, *lo_hi['lead'], 92, SOLO[genre])
        elif seg[2] == 's': st.solo('answer', seg, *lo_hi['answer'], 86, SOLO[genre])
        else: sing('brassA', parse(TUNE['A3']), seg[0] * 4, fit(parse(TUNE['A3']), 62, 84), 102)  # the shout chorus: the brass on the tune
    # ---- the tune comes back, the tag, the ending
    for seg in segs[5 + len(solos):]:
        if seg[2] == 'B' and solos: sing('lead', parse(T['bpick']), (seg[0] - 1) * 4, up, 96)  # (the pickup into the bridge, over the chorus's last bar)
        if seg[2] == 'A3' and segs[segs.index(seg) - 1][2] in ('S', 's', '!'): sing('lead', parse(PICKUP), (seg[0] - 1) * 4, up, 96)
        tune(seg, True)
    b.articulate(['lead', 'answer', 'brassA'], detach=.68 if g['feel'] in ('swing', 'blues') and bpm >= 90 else 0)
    # the last chord: the lead on the tonic at the top of its range, the answer under it
    th = (n - 1) * 4; top = max(x for x in range(lead[2], lead[3] + 1) if x % 12 == key)
    under = next((top - gp for gp in (3, 4, 8, 9, 5) if (top - gp) % 12 in tones(zc)), top - 12)

    # ---- sections of horns: the shout chorus in block harmony, the answering section in three parts, the kicks
    def under_all(src, parts, gaps, drop=8):
        for (ch, t, dur, p, v, ns) in [x for x in b.notes if x[0] == b.chans[src]]:
            cht = b.chart.at(t + .51) if (t % 1) > .49 and dur >= .6 else b.chart.at(t)
            good = strong_pcs(cht) | tones(cht); x = p
            for part in parts:
                x = next((x - gap for gap in gaps if (x - gap) % 12 in good), x - 4)
                b.notes.append((b.chans[part], t, dur, x, max(1, v - drop), ns))
    if brass:
        under_all('brassA', brass[1:], (3, 4, 5, 2, 6)); under_all('answer', ('answer2', 'answer3'), (3, 4, 5, 8), 12)
        for s0, nb, name in segs[1:]:
            if name in ('S', 's', '!', 'T', 'Z'): continue
            for bar in range(s0 + 3, s0 + nb - 1, 4):  # into every fourth bar (the eighth is a break)
                t0 = bar * 4
                for o, du, vv in ((2.5, .3, 86), (3.5, 1.0, 96)):
                    for i, x in enumerate(voicing(b.chart.at(t0 + o + .51), 55, 79)[::-1]): b.note(brass[i], t0 + o, du, x, vv - 4 * i + rng.randint(-3, 3))
                    for d_, v_ in ((38, 92), (36, 96)): b.note('drums', t0 + o, .1, d_, v_)
                b.note('drums', t0 + 2, .1, 38, 70)
    st.clear_bass(); st.clear_comp([cname] + ([comp2] if comp2 else []) + (['pad'] if g.get('pad') else []))

    # ---- dynamics: the band grows through the head, sits under the first chorus, and plays out when the tune returns
    def dyn(t):
        bar = t / 4
        if bar < head0: return .9
        if bar < at('B')[0]: return .92 if bar < at('A2')[0] else .98
        if bar < segs[5][0]: return 1.02 if bar < at('A3')[0] else 1.1
        if bar < back0: return 1.2 if any(s[2] == '!' and s[0] <= bar for s in solos) else .9 + .22 * (bar - segs[5][0]) / max(1, back0 - segs[5][0])
        return 1.16
    soft = .5 if slow else 1
    b.shape(rhythm, lambda t: 1 + (dyn(t) - 1) * soft)

    # ---- breaks and stop time: the band stops together and the drums fill
    brushes = dkit == BRUSH_KIT or bool(g.get('soft')); run, run_end = g.get('fill', (38, (45, 41)))
    def hit(t, dur=.5, vel=100, crash=True):
        ch = b.chart.at(t + .01)
        for x in voicing(ch): b.note(cname, t, dur, x, vel - 14, tri=True)
        if comp2:
            for x in voicing(ch, 62, 78)[-3:]: b.note(comp2, t, min(dur, .3), x, vel - 18, tri=True)
        r = 24 + ch[0] % 12; b.note('bass', t, dur + .1, r + 12 if r < 31 else r, vel, tri=True)
        for d_, v_ in ((36, vel), (38, vel - 10)) + (((49, vel - 4),) if crash and not brushes else ()): b.note('drums', t, .4, d_, v_ - (30 if brushes else 0), tri=True)
        for i, part in enumerate(brass):
            b.note(part, t, dur, voicing(ch, 55, 79)[::-1][i], vel - 6 - 4 * i, tri=True)
    def clear(bar, upto=4.0):  # the rhythm section lays out from just after beat one of a bar
        t0, t1 = bar * 4, bar * 4 + upto; chans = {b.chans[x] for x in rhythm}; kept = []
        for x in b.notes:
            if x[0] in chans and t0 - .01 <= x[1] < t1: continue
            if x[0] in chans and x[1] < t0 and x[1] + x[2] > t0 + .4: x = (x[0], x[1], t0 + .4 - x[1], *x[3:])
            kept.append(x)
        b.notes = kept
    def fill(bar, start=2.0):  # the drums back in: a run round the kit into the next bar
        steps = [start + k * .5 for k in range(int(round((4 - start) * 2)))]
        for i, o in enumerate(steps): b.note('drums', bar * 4 + o, .1, run if (brushes and not g.get('fill')) or i < len(steps) - 2 else run_end[i - len(steps) + 2], (52 if brushes else 78) + i * (4 if brushes else 6))
    for s0, nb, name in segs:
        if name in ('A2', 'A3', 'B', 'T', '!', 'S', 's'):
            clear(s0 + nb - 1); hit((s0 + nb - 1) * 4, crash=False); fill(s0 + nb - 1, 2.0 if name != 'B' else 1.0)
    if g.get('birds'):  # the surf under the intro, chimes at the top and into the bridge, and a bird in every break
        b.note('surf', 0, head0 * 4, 60, 50); b.note('chimes', 0, 6, 72, 64); b.note('birds', 5, 2, 67, 52); b.note('birds', 11, 2.5, 72, 46)
        for s0, nb, name in segs:
            if name == 'B': b.note('chimes', s0 * 4 - .5, 6, 74, 56)
            if name in ('A2', 'A3', 'B', 'S', 's'): b.note('birds', (s0 + nb - 1) * 4 + rng.choice([.75, 1, 1.5]), 2.5, rng.choice([64, 67, 69, 72, 74]), rng.randint(44, 60))
        b.note('drums', (at('B')[0] + 7) * 4 + .5, 1, 58, 62)  # (and a vibraslap in the bridge's break)
    # the ending: stop time under the tune's last phrase (hits on its accents), then the last chord
    clear(z0); hit(z0 * 4, .4); hit(z0 * 4 + 1.5, .8, 104); fill(z0, 3.0)
    clear(z0 + 1)
    if button:  # a short hit, and the stinger
        for t, du, v in ((th, .4, 106), (th + 2, 3.2, 112)):
            hit(t, du, v); b.note('lead', t, du, top, v, tri=True); b.note('answer', t, du, under, v - 8, tri=True)
            if octaves: b.note('lead', t, du, top - 12, v - 10, tri=True)
        b.ending(n - 1, None, ritard=False)
    else:  # a ritard through the last phrase into a chord that rings
        t = b.ending(n - 1, None)
        hit(t, 6, 92, crash=False); b.note('lead', t, 6, top, 96); b.note('answer', t, 6, under, 84)
        b.note('drums', t, 6, 49 if not brushes else 38, 70 if not brushes else 40)
        if g.get('birds'): b.note('chimes', t, 8, 76, 66); b.note('surf', t, 8, 60, 44); b.note('birds', t + 2, 3, 71, 48)
    if g.get('pans'): b.notes = [x for x in b.notes if x[0] != 9]  # a steel band alone: nobody at the kit
    return b, f"{g['era']}: {lead[1]} and {answer[1]}", key


def version(tune, i):
    genre, shift, bpm, lead, answer, after = STYLES[i]
    story.USED.clear()  # (each version is built from a clean slate, so it is the same whichever others are built with it)
    return build(tune, genre, shift, bpm, lead, answer, after, random.Random(7000 + i + 100 * list(TUNES).index(tune)))


def one(job):
    from render import render
    import chip, chiptune
    tune, i, ir = job; genre = STYLES[i][0]; band, _, _ = version(tune, i); slug = f"{TUNES[tune]['file']}-{genre}"
    line = render((slug, band, ir))
    mid = os.path.join(chiptune.TMP, f'chip-{slug}.mid'); band.write(mid, set(band.progs) - FX)
    chiptune.encode(chip.render(mid), os.path.join(chiptune.OUT, slug + '.mp3'), norm=True)
    return line + ', and chip'


if __name__ == '__main__':
    from render import room, TMP
    want = set(sys.argv[1:]); tunes = (want & set(TUNES)) or set(TUNES); styles = want - set(TUNES); listing = []
    for T in TUNES.values():
        for text in list(T['tune'].values()) + [T['pickup'], T['bpick'], T['call']]: parse(text)
    ir = os.path.join(TMP, 'lounge-room.wav'); room(ir)
    for tune, T in TUNES.items():
        for i, (genre, *_rest) in enumerate(STYLES):
            band, style, key = version(tune, i)
            listing.append({'title': T['title'], 'by': style, 'tune': tune, 'genre': genre, 'family': 'tropics' if genre in TROPICS else 'jazz', 'key': key, 'mode': band.mode,
                            'src': f"assets/music/{T['file']}-{genre}.mp3", 'chip': f"assets/music/chip/{T['file']}-{genre}.mp3"})
    jobs = [(tune, i, ir) for tune in TUNES if tune in tunes for i, s in enumerate(STYLES) if not styles or s[0] in styles]
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        for line in pool.imap(one, jobs): print(line, flush=True)
    with open(os.path.join(ROOT, 'js', 'content', 'theme.js'), 'w') as f:
        f.write("// The game's themes, \"Rolling Paradise\" and \"Lucky Lagoon\", each in the band's fifteen styles: eight kinds of jazz\n"
                "// and seven from the tropics (written by tools/jazz/theme.py: edit theme.py and render, not this file). The title\n"
                "// screen plays one tune through its styles in turn, a different tune and style first each time.\n")
        f.write('export const THEME = [\n' + ''.join(f'  {json.dumps(x, ensure_ascii=False)},\n' for x in listing) + '];\n')
    print(f'{len(jobs)} versions rendered, {len(listing)} listed')
