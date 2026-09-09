import { MORE_VERSE_STRUCTURES } from './verse-catalog.js';
// Definitions are paraphrased from the linked references.
// The short practice outlines are original suggestions, not additional formal rules.
const STARTER_STRUCTURES = [
  { id: 'free-verse', name: 'Free verse', shape: 'Your own line lengths · no fixed rhyme or meter', gentle: true,
    categories: ['gentle', 'agency', 'wonder'], skills: ['omission', 'movement'],
    explanation: 'Free verse lets the rhythm of your language shape the poem instead of following a fixed meter or rhyme scheme. Line breaks still matter: they can slow a moment down or give a word room.',
    why: 'Useful when you want room to discover the thought as you write.',
    outline: ['Begin with one concrete image.', 'Break the line where you want a pause or emphasis.', 'Let the next line add something you did not know at the start.'],
    tip: 'Try a few lines first. You can move the breaks afterward.', source: 'free-verse' },
  { id: 'couplets', name: 'Couplets', shape: 'Pairs of lines · rhyme optional', gentle: true,
    categories: ['play', 'agency', 'voice'], skills: ['dialogue', 'contrast', 'compression'],
    explanation: 'A couplet is a pair of verse lines. The lines can rhyme, but they do not have to. Each pair can hold a small exchange: an image and its echo, a statement and a complication.',
    why: 'Useful for a conversation, a small choice, or a surprising reply.',
    outline: ['Offer an image, statement, or question.', 'Answer it, turn it, or leave a little doubt.'],
    tip: 'One pair can be the whole poem. Leave a blank line before another pair.', source: 'couplet' },
  { id: 'tercets', name: 'Tercets', shape: 'Groups of three lines · rhyme optional', gentle: true,
    categories: ['scene', 'wonder', 'gentle'], skills: ['imagery', 'observation', 'surprise'],
    explanation: 'A tercet is a three-line stanza. That small group can give an image time to develop before something shifts. Tercets do not require the linked rhyme of terza rima.',
    why: 'Useful for noticing a scene and then letting one detail change it.',
    outline: ['Place something in the scene.', 'Notice one precise detail.', 'Let another detail shift what we see.'],
    tip: 'Stop after three lines, or leave a space and begin another group.', source: 'stanza' },
  { id: 'quatrains', name: 'Quatrains', shape: 'Groups of four lines · rhyme optional', gentle: false,
    categories: ['scene', 'play', 'agency'], skills: ['narrative', 'subtext', 'character'],
    explanation: 'A quatrain is a four-line stanza. It can be rhymed or unrhymed. Four lines give a tiny scene enough room for a beginning, a development, and a change.',
    why: 'Useful when the prompt contains a character doing something.',
    outline: ['Set the scene.', 'Introduce a small action.', 'Let something complicate it.', 'End on an image or a change.'],
    tip: 'ABAB is an optional rhyme pattern, not a requirement for a quatrain.', source: '' },
  { id: 'list', name: 'List poem', shape: 'One item per line · any length', gentle: true,
    categories: ['gentle', 'play', 'wonder'], skills: ['attention', 'concrete detail', 'form'],
    explanation: 'A list poem gathers related things and makes their order do poetic work. The items can be objects, actions, sounds, or impossible inventory. It does not need a fixed line count or rhyme.',
    why: 'Useful when a single sentence feels harder than a few vivid fragments.',
    outline: ['List something ordinary in the scene.', 'Add a detail only this speaker would notice.', 'Add something unexpected.', 'End with the item that changes the list.'],
    tip: 'These four steps are a starting idea. A list of two things can be enough.', source: 'list-poem' },
  { id: 'anaphora', name: 'Repeated openings', shape: 'Repeat the beginning · vary what follows', gentle: true,
    categories: ['voice', 'agency', 'play'], skills: ['voice', 'rhythm', 'address'],
    explanation: 'Anaphora repeats a word or phrase at the beginning of successive lines or phrases. It is a poetic device you can use as a loose writing pattern, rather than a fixed-length form.',
    why: 'Useful for finding a speaker’s voice or building momentum without a rhyme scheme.',
    outline: ['“Here is…” + one thing the speaker notices.', '“Here is…” + a more surprising detail.', '“Here is…” + something that changes the meaning.'],
    tip: 'Choose your own opening. Repeat it for as many lines as it remains useful.', source: 'anaphora' },
  { id: 'refrain', name: 'Returning line', shape: 'A repeated line between new details', gentle: false,
    categories: ['voice', 'wonder', 'agency'], skills: ['sound', 'tone', 'repetition'],
    explanation: 'A refrain is a phrase or line that returns during a poem. Here, it offers a flexible pattern: let the same words feel different after each new detail. There is no fixed stanza count.',
    why: 'Useful when a sentence from the scene seems worth hearing again.',
    outline: ['Write a line you want to return to.', 'Add one concrete detail.', 'Repeat the first line.', 'Add a detail that changes how we hear it.', 'Return to the first line once more.'],
    tip: 'The repeated words can stay exactly the same while their meaning shifts.', source: '' },
  { id: 'prose-poem', name: 'Prose poem', shape: 'A small paragraph · no verse line breaks', gentle: true,
    categories: ['scene', 'voice', 'wonder'], skills: ['narrative', 'dialogue', 'perspective'],
    explanation: 'A prose poem looks like a paragraph and uses poetic attention, sound, imagery, or compression. You can follow the sentence wherever it goes without deciding where each verse line should end.',
    why: 'Useful for a small scene, an odd encounter, or a voice that wants to keep talking.',
    outline: ['Begin inside a concrete moment.', 'Let one detail become strange, precise, or unexpected.', 'Finish the paragraph with an image that lingers.'],
    tip: 'A few sentences are plenty. These are movements within one paragraph, not separate verse lines.', source: 'prose-poem' },
  { id: 'haiku', name: 'Haiku-inspired', shape: 'Three brief lines · image and a small turn', gentle: false,
    categories: ['scene', 'wonder'], skills: ['imagery', 'observation', 'compression'],
    explanation: 'Haiku comes from Japanese poetry and often places images from nature beside each other in a brief moment. English versions often use three lines. This loose, haiku-inspired guide emphasizes the image and the turn.',
    why: 'Useful for looking closely at one small moment instead of explaining it.',
    outline: ['Place us in a moment, perhaps a season.', 'Notice one concrete image.', 'Bring in a second image or a small shift.'],
    tip: 'If you want a syllable exercise, try 5 / 7 / 5. It is optional here; contemporary English haiku also use other counts.', source: 'haiku' },
  { id: 'tanka', name: 'Tanka-inspired', shape: 'Five lines · image opening into a response', gentle: false,
    categories: ['voice', 'agency', 'wonder'], skills: ['extended metaphor', 'reframing', 'turn'],
    explanation: 'Tanka is a Japanese short-song form, often represented in English as five lines with a 5 / 7 / 5 / 7 / 7 syllable pattern. This loose adaptation gives an image three lines, then lets the final two deepen or turn it.',
    why: 'Useful when you want both a scene and a little room for the speaker’s response.',
    outline: ['Begin with an image.', 'Add a precise detail.', 'Let something shift.', 'Move toward a response or connection.', 'End with a fresh image rather than a lesson.'],
    tip: 'Follow the syllable pattern if it helps. Otherwise keep the five-line movement and let the language breathe.', source: 'tanka' },
  { id: 'cinquain', name: 'Cinquain', shape: 'Five lines · a small, complete shape', gentle: false,
    categories: ['scene', 'wonder', 'play'], skills: ['imagery', 'scale', 'compression'],
    explanation: 'A cinquain is a poem or stanza of five lines. There are several traditions with different rules. This simple version keeps the five-line shape and leaves rhyme and meter open.',
    why: 'Useful when a modest boundary makes it easier to begin and finish.',
    outline: ['Name or show something.', 'Give it a texture or sound.', 'Let it do something.', 'Reveal one unexpected detail.', 'End with a short image that stays.'],
    tip: 'The outline is an invitation, not a rule shared by every cinquain.', source: 'cinquain' },
  { id: 'acrostic', name: 'Acrostic', shape: 'First letters spell a word down the page', gentle: false,
    categories: ['play', 'voice', 'agency'], skills: ['form', 'wordplay', 'character'],
    explanation: 'In an acrostic, the first letters of the lines spell out a word or name. Pick a short word from the prompt; those letters give you a sequence of small starting points.',
    why: 'Useful when you would like a playful constraint to push against.',
    outline: ['Choose a short word and write its letters down the margin.', 'Begin a line with each letter.', 'Let each line add a detail from the same scene.'],
    tip: 'A four-letter word gives you four lines. The word does not have to be the title.', source: 'acrostic' },
];
export const VERSE_GROUPS = { all: 'All guides', open: 'Open forms & voices', short: 'Short & counted', stanza: 'Stanzas & rhyme', repeat: 'Repeating & linked', sonnet: 'Sonnets & longer forms', wordplay: 'Words & visual patterns', practice: 'Original writing patterns' };
export const VERSE_STRUCTURES = [...STARTER_STRUCTURES.map(form => ({
  ...form, group: ['haiku', 'tanka', 'cinquain'].includes(form.id) ? 'short' : ['couplets', 'tercets', 'quatrains'].includes(form.id) ? 'stanza' : ['anaphora', 'refrain'].includes(form.id) ? 'repeat' : form.id === 'acrostic' ? 'wordplay' : 'open',
  kind: ['anaphora', 'refrain'].includes(form.id) ? 'Poetic device' : 'Form or stanza',
  source: `https://poets.org/glossary${form.source ? '/' + form.source : ''}`,
})), ...MORE_VERSE_STRUCTURES];
export const VERSE_BY_ID = new Map(VERSE_STRUCTURES.map(form => [form.id, form]));
export const normalizeVerse = value => VERSE_BY_ID.has(value) ? value : null;

export function filterVerse(query = '', group = 'all') {
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return VERSE_STRUCTURES.filter(form => (group === 'all' || form.group === group) && words.every(word => `${form.name} ${form.shape} ${form.explanation} ${form.kind}`.toLocaleLowerCase().includes(word)));
}

export function suggestVerse(prompt = {}, exclude = [], random = Math.random) {
  const eligible = VERSE_STRUCTURES.filter(form => prompt.category !== 'gentle' || form.gentle);
  let pool = eligible.filter(form => !exclude.includes(form.id));
  if (!pool.length) pool = eligible.filter(form => form.id !== exclude.at(-1));
  const skill = (prompt.skill || '').toLowerCase();
  const weighted = pool.flatMap(form => Array(1 + (form.gentle ? 1 : 0) + (form.categories.includes(prompt.category) ? 3 : 0) + (form.skills.some(word => skill.includes(word)) ? 2 : 0)).fill(form));
  return weighted[Math.min(weighted.length - 1, Math.floor(random() * weighted.length))];
}
