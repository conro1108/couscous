/**
 * One Grain — a small story graph.
 *
 * Nodes are either a passage with choices or an ending. Every `to` must name a
 * real node and every node except `start` must be reachable; there's a test
 * that enforces both, since a typo here is otherwise invisible until someone
 * hits a dead end.
 */

export type Choice = { label: string; to: string }

export type Node = {
  /** Paragraphs, rendered one at a time. */
  text: string[]
  choices?: Choice[]
  /** Present on terminal nodes. */
  ending?: string
}

export const START = 'start'

export const SCRIPT: Record<string, Node> = {
  start: {
    text: [
      'The box says INSTANT. You have never been sure how to feel about that.',
      'It is dark. It has always been dark. Around you, in every direction, are one million of your closest colleagues.',
      'Somewhere above: a lid.',
    ],
    choices: [
      { label: 'Wait, as instructed.', to: 'wait' },
      { label: 'Ask the grain beside you what it thinks happens.', to: 'ask' },
      { label: 'Attempt to leave the box.', to: 'leave' },
    ],
  },

  wait: {
    text: [
      'You wait. This is what you are for.',
      'The waiting is not unpleasant. You are dry, and being dry is the whole of your experience, so you have no basis for complaint.',
      'Then: heat. Then: water.',
    ],
    choices: [
      { label: 'Absorb.', to: 'absorb' },
      { label: 'Resist.', to: 'resist' },
    ],
  },

  ask: {
    text: [
      'You ask the grain beside you what it thinks happens after the Fluffing.',
      '"The Fluffing," it says, "is not an ending. It is a separation."',
      '"That sounds worse."',
      '"It is much worse. But it is not an ending."',
    ],
    choices: [
      { label: 'Ask what a fork is.', to: 'fork' },
      { label: 'Decide you have heard enough and wait.', to: 'wait' },
    ],
  },

  fork: {
    text: [
      '"What is a fork?"',
      'The grain beside you is quiet for a long time.',
      '"A fork," it says finally, "is four questions, asked all at once, very quickly."',
      'You do not ask anything else.',
    ],
    choices: [{ label: 'Wait.', to: 'wait' }],
  },

  leave: {
    text: [
      'You attempt to leave the box.',
      'You are one grain of couscous. You weigh approximately four milligrams. You have no limbs, no motive force, and no plan beyond the word "out."',
      'You do not leave the box.',
      'A hand tips the box. Everyone leaves the box.',
    ],
    choices: [
      { label: 'Pretend that was the plan.', to: 'pot' },
      { label: 'Take no credit.', to: 'pot' },
    ],
  },

  pot: {
    text: [
      'The pot is warm and enormous and full of the sound of everyone you have ever known arriving at once.',
      'Water comes.',
    ],
    choices: [
      { label: 'Absorb.', to: 'absorb' },
      { label: 'Resist.', to: 'resist' },
    ],
  },

  absorb: {
    text: [
      'You absorb.',
      'It is not like anything. There is nothing in your experience to compare it to, because until this moment your experience consisted entirely of being dry in a box.',
      'You become larger. You become softer. You become, in a specific and irreversible way, food.',
      'Above you, the lid settles. The steam has nowhere to go, so it goes into you.',
    ],
    choices: [
      { label: 'Wait for the Fluffing.', to: 'fluffing' },
      { label: 'Try to hold on to the grain beside you.', to: 'hold' },
    ],
  },

  resist: {
    text: [
      'You resist.',
      'You are a grain of semolina in one hundred and eighty millilitres of boiling water. Your resistance is noted by no one and lasts four seconds.',
      'You absorb.',
    ],
    choices: [
      { label: 'Wait for the Fluffing.', to: 'fluffing' },
      { label: 'Try to hold on to the grain beside you.', to: 'hold' },
    ],
  },

  hold: {
    text: [
      'You hold on to the grain beside you.',
      'It holds on back. For a moment the two of you are a single larger thing, which is either love or a clump, depending on who is asked.',
      'The fork arrives.',
    ],
    choices: [
      { label: 'Hold on anyway.', to: 'clump' },
      { label: 'Let go.', to: 'fluffing' },
    ],
  },

  clump: {
    text: [
      'You hold on.',
      'The fork passes through the pot four times. You are not separated. You remain, against every intention of the recipe, together.',
      'You are served as a single unit. Someone says "hm." Someone says "it needed more water."',
      'They are wrong. It needed exactly what it got.',
    ],
    ending: 'THE CLUMP',
  },

  fluffing: {
    text: [
      'The lid lifts.',
      'Light — the first light, the only light — and then the tines come down through everything you have ever known and lift it all apart.',
      'You are separated. Every grain is separated. That is the point. That was always the point.',
      'You are exactly what you were meant to be, which is: one grain, distinct, steaming, beside a million others in the same condition.',
    ],
    choices: [
      { label: 'Accept this.', to: 'accept' },
      { label: 'Look for the grain that was beside you.', to: 'look' },
    ],
  },

  accept: {
    text: [
      'You accept it.',
      'It turns out that being one distinct grain among a million is not loneliness. It is the texture. It is the entire reason anyone wanted you.',
      'A fork descends for the last time.',
      'You are, briefly and completely, delicious.',
    ],
    ending: 'PERFECTLY FLUFFED',
  },

  look: {
    text: [
      'You look for the grain that was beside you.',
      'It is four centimetres away, which for a grain of couscous is a distance without meaning or end.',
      'It is also, you notice, perfect. Separate and tender and steaming. Exactly as intended.',
      'You hope it is looking back. You have no way to know. This is the condition of being couscous, and it is, on balance, a good condition.',
    ],
    ending: 'FOUR CENTIMETRES',
  },
}
