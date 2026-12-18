type Scene = {
  title: string
  text: string
  view: 'box' | 'table' | 'pot' | 'floor' | 'sky'
  guest?: 'raisin' | 'crowd' | 'fork' | 'friend'
  choices?: [string, string][]
}

export const tale: Record<string, Scene> = {
  start: {
    title: 'The box',
    view: 'box',
    guest: 'crowd',
    text: 'You are one grain of couscous. The box says “serves four.” There are 18,402 of you. Nobody knows which four of you it means.',
    choices: [
      ['Volunteer', 'volunteer'],
      ['Call a meeting', 'meeting'],
      ['Slip out through the flap', 'flap'],
    ],
  },
  volunteer: {
    title: 'The chosen four',
    view: 'pot',
    guest: 'raisin',
    text: 'You land in a pot with 18,401 other volunteers and a raisin called Len. Len says he can get you out. He needs you to pretend to be his son.',
    choices: [
      ['Hi, Dad', 'dad'],
      ['I want to be dinner', 'dinner'],
    ],
  },
  meeting: {
    title: 'Any other business?',
    view: 'box',
    guest: 'crowd',
    text: 'The meeting is a disaster. Everyone puts their hand up to speak. Nobody has hands. A small voice proposes you all unionize.',
    choices: [
      ['Go on strike', 'strike'],
      ['Go and find the voice', 'voice'],
    ],
  },
  voice: {
    title: 'Between the folds',
    view: 'box',
    guest: 'friend',
    text: 'It’s the grain from the serving suggestion on the front of the box. “I did one modeling job in 2012,” she says. “They still use that photo.”',
    choices: [
      ['Ask for an autograph', 'fame'],
      ['Help her escape', 'escape'],
    ],
  },
  flap: {
    title: 'A small step',
    view: 'table',
    guest: 'fork',
    text: 'You’re on the counter. An enormous fork descends and stops an inch above you. “Thank God,” it says. “Can you get between my teeth?”',
    choices: [
      ['Climb aboard', 'teeth'],
      ['Roll off the edge', 'floor'],
    ],
  },
  teeth: {
    title: 'Tine travel',
    view: 'sky',
    guest: 'fork',
    text: 'Wedged between the middle prongs is a much older version of you. “Don’t get on the fork,” you tell yourself, a little late.',
    choices: [
      ['Push yourself out', 'loop'],
      ['Ask for lottery numbers', 'lottery'],
    ],
  },
  floor: {
    title: 'Under the fridge',
    view: 'floor',
    guest: 'raisin',
    text: 'You meet Len, a raisin who went missing in 1998. He’s been working on a scale model of the kitchen made entirely of crumbs.',
    choices: [
      ['Help with the kitchen', 'model'],
      ['Ask how to get back up', 'escape'],
    ],
  },
  strike: {
    title: 'Collective bargaining',
    view: 'table',
    guest: 'crowd',
    text: 'You refuse to separate when fluffed. The chef offers you dental, a sprig of parsley and five minutes of paid rest under a lid.',
    choices: [
      ['Accept the deal', 'deal'],
      ['Demand a seat at the table', 'seat'],
    ],
  },
  dad: {
    title: 'Family business',
    view: 'table',
    guest: 'raisin',
    text: '“I asked for no raisins.” A hand picks Len out of the pot. He reaches back for you. You now understand why he needed a son.',
    choices: [
      ['Take his hand', 'family'],
      ['Stay with the others', 'dinner'],
    ],
  },
  dinner: {
    title: 'Plating up',
    view: 'table',
    guest: 'fork',
    text: 'You’re carried to the table on a nice plate. A diner takes a photo. It’s your first sunset, and your last chance to do something weird.',
    choices: [
      ['Smile for the camera', 'fame'],
      ['Make a run for it', 'floor'],
      ['Be couscous', 'served'],
    ],
  },
  escape: {
    title: 'The open window',
    view: 'sky',
    guest: 'friend',
    text: 'A breeze catches you on the way out. You see the kitchen, the house, the whole town. You have about three seconds to pick a new life.',
    choices: [
      ['Aim for the beach', 'sand'],
      ['Land in a flowerpot', 'garden'],
    ],
  },
  deal: {
    title: 'One giant cous',
    view: 'pot',
    guest: 'crowd',
    text: 'The lid comes off. You’ve fused into a single dumpling. For the first time in recorded history, every grain is in complete agreement.',
  },
  seat: {
    title: 'Table for one',
    view: 'table',
    text: 'The chef makes you a tiny chair. You order the couscous. It takes a second for the implications to sink in.',
  },
  family: {
    title: 'Raisin’ a son',
    view: 'sky',
    guest: 'raisin',
    text: 'Len puts your picture in his wallet. Every September he stands you against the doorframe and draws a new line over the old one.',
  },
  served: {
    title: 'A job well done',
    view: 'table',
    guest: 'crowd',
    text: '“That was lovely,” says one of the four. Oh. That’s what it meant.',
  },
  fame: {
    title: 'Serving suggestion',
    view: 'box',
    guest: 'friend',
    text: 'Your face ends up on six million boxes. Your mother recognizes you immediately. Everyone else needs you to point.',
  },
  sand: {
    title: 'Deep cover',
    view: 'sky',
    guest: 'crowd',
    text: 'You are now a grain of sand. Nobody suspects a thing until it rains and you double in size.',
  },
  garden: {
    title: 'The long game',
    view: 'sky',
    text: 'You wait patiently to become a wheat field. In the spring a very kind worm explains what pasta is.',
  },
  model: {
    title: 'A smaller kitchen',
    view: 'floor',
    guest: 'raisin',
    text: 'You finish the fridge. Under it, a tiny raisin is building an even smaller kitchen. He looks up and waves.',
  },
  loop: {
    title: 'Tine after tine',
    view: 'sky',
    guest: 'fork',
    text: 'You fall neatly into the space you just vacated. Years pass. A young, familiar face appears. You know exactly what to say.',
  },
  lottery: {
    title: 'Instant millionaire',
    view: 'table',
    guest: 'fork',
    text: 'You win the jackpot. The check is made out to “Couscous.” The bank insists all 18,402 of you must be present.',
  },
}

export const endings = Object.keys(tale).filter((id) => !tale[id].choices)
