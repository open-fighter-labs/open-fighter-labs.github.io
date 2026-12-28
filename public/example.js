const example = {
  premise:
    'Six fighters and two players. A champion accepts a medal for a rescue, but the person who saved him is in the crowd. Let the winner and the choice in front of the cameras change the ending independently.',
  reply: {
    title: 'The Open Door',
    hook: 'Every time Arin Vale bows, a door opens onto the night the arena fell. Tonight someone on the other side is holding it shut.',
    scenes: [
      'Flashbulbs. Arin accepts a medal for pulling Tavi Rook out of the wreckage. A thumb covers a scratched line on the back. Arin bows. Behind the podium, a service door rattles in its frame.',
      'Three knocks. In the first arena beyond the door, a bronze Arin carries Tavi down a flight of steps. In the next, the stands are gone. On the bare concrete, a trail of red harness threads leads up those same steps.',
      'Arin follows the threads into a ring. Tavi catches Arin’s elbow before a loose step gives way. Arin jerks free. Tavi points to the only exit, where a hundred cameras are waiting. The bell rings.',
    ],
    question: 'What does Arin do with the medal?',
    roster: [
      {
        name: 'Arin Vale',
        role: 'The champion',
        style: 'Pressure boxing',
        special: 'Exit Rush',
        look: 'Cobalt half-coat, white wraps, a medal held tight against the sternum.',
        beat: 'Arin punches straight through a swinging door, then ducks beneath a beam that fell in a different world.',
      },
      {
        name: 'Tavi Rook',
        role: 'The rescuer',
        style: 'Counter grappling',
        special: 'Carry Through',
        look: 'Vermilion rescue harness, cropped curls, one torn sleeve around the wrist.',
        beat: 'Tavi slips under a punch. For half a second, the throw becomes a fireman’s carry. Arin’s feet tuck up by instinct.',
      },
      {
        name: 'Vesper',
        role: 'The monument',
        style: 'Armored palm strikes',
        special: 'Gilded Fault',
        look: 'Cracked bronze, a wreath fused to one shoulder, Arin’s stance in reverse.',
        beat: 'The statue steps off its plinth. A blow splits its bronze shoulder. Beneath the gold, the sculptor carved Tavi’s harness.',
      },
      {
        name: 'Mara Quell',
        role: 'The ringside medic',
        style: 'Defensive footwork',
        special: 'Pulse Check',
        look: 'Mint jacket with split tails and red medical tape around two fingers.',
        beat: 'Mara aligns two old wristbands. Arin’s reads ADMITTED. Tavi’s reads ESCORT. Both bear the same minute.',
      },
      {
        name: 'Oren Toll',
        role: 'The bell keeper',
        style: 'Rhythm kickboxing',
        special: 'Offbeat',
        look: 'Indigo trousers, copper ankle bells and a long white braid.',
        beat: 'Oren catches the bell rope between his ankles. In the sudden quiet, three knocks come from under the steps. Tavi knocks back.',
      },
      {
        name: 'Lumi Ash',
        role: 'The projectionist',
        style: 'Feints and traps',
        special: 'Jump Cut',
        look: 'Amber visor, violet film strips and triangular sleeves that hide the hands.',
        beat: 'Lumi feeds the discarded frames back through the projector. A small hand reaches out of the dust. The white wraps are Arin’s.',
      },
    ],
    choices: [
      {
        label: 'reveal',
        p1: 'Arin wins. The flash catches a name on the medal. TAVI ROOK. Arin takes the long way down the steps, past the empty plinth, and holds the door for Tavi.',
        p2: 'Tavi wins. Arin turns the medal toward the cameras. Tavi turns it a little farther, until Arin can read the words too. This time they walk out side by side.',
      },
      {
        label: 'hide',
        p1: 'Arin wins. The fist closes. Outside, a second statue is going up. A worker chisels the same closed fist into the bronze. Three knocks sound inside it.',
        p2: 'Tavi wins. Arin slips the medal into a pocket. The photographers follow Tavi out. Alone in the wreckage, Arin knocks three times. A hand reaches back through the gap. It wears white wraps.',
      },
    ],
  },
};
