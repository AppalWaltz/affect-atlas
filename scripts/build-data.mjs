// Authoring source of truth. Define each word once with its parent ids.
// Run `node scripts/build-data.mjs` to emit src/data/emotions.json with
// reciprocal edges, BFS-computed depth, and a symmetry/membership validation pass.
//
// Membership rule (the "Affective Dependency Test"): a word belongs only if its
// primary meaning is inextricably rooted in a specific affective state. `type`
// tags how it relates to that root: emotion | mood | trait | appraisal | behavior | disorder.
// `depth` is structural (graph distance from a root) and is computed, never authored.
// `register` and `origin` are independent lexical facets — a loanword or clinical
// term may sit at ANY depth.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// Row shape: { id, label, tier, type, v, a, reg?, origin?, parents:[], def, logic }
// reg defaults "everyday", origin defaults "English".
const E = "everyday";
const rows = [
  // ---------------- ROOTS ----------------
  { id: "anger", label: "Anger", tier: "Primary", type: "emotion", v: -0.6, a: 0.8, parents: [], def: "The response to an obstacle, offense, or blocked goal.", logic: "Fast, automatic, cross-cultural state requiring little processing." },
  { id: "fear", label: "Fear", tier: "Primary", type: "emotion", v: -0.7, a: 0.8, parents: [], def: "The response to a perceived threat or danger.", logic: "Biological flash organized around threat and time." },
  { id: "sadness", label: "Sadness", tier: "Primary", type: "emotion", v: -0.7, a: 0.25, parents: [], def: "The response to loss, defeat, or deprivation.", logic: "Biological flash organized around loss." },
  { id: "joy", label: "Joy", tier: "Primary", type: "emotion", v: 0.8, a: 0.6, parents: [], def: "The response to reward, success, or connection.", logic: "Biological flash organized around reward and safety." },
  { id: "disgust", label: "Disgust", tier: "Primary", type: "emotion", v: -0.6, a: 0.5, parents: [], def: "The response to contamination, toxicity, or moral violation.", logic: "Hijacks immune-avoidance circuitry for social/moral threats." },
  { id: "surprise", label: "Surprise", tier: "Primary", type: "emotion", v: 0.0, a: 0.7, parents: [], def: "The brief, neutral orientation to unexpected stimuli.", logic: "A transitional 'hardware reset' that clears working memory." },
  { id: "love", label: "Love / Attachment", tier: "Primary", type: "emotion", v: 0.8, a: 0.5, parents: [], def: "The drive for proximity, pair-bonding, and affection.", logic: "Shaver's addition; organizes hundreds of attachment words." },
  { id: "anticipation", label: "Anticipation / Interest", tier: "Primary", type: "emotion", v: 0.3, a: 0.6, parents: [], def: "The drive for exploration, expectancy, and seeking.", logic: "Panksepp's SEEKING system; dopamine-driven exploration." },

  // ---------------- ANGER ----------------
  { id: "hostility", label: "Hostility", tier: "Vector", type: "emotion", v: -0.6, a: 0.7, parents: ["anger"], def: "Adversarial anger directed outward at others.", logic: "Vector: outward, targeted." },
  { id: "frustration", label: "Frustration", tier: "Vector", type: "emotion", v: -0.5, a: 0.6, parents: ["anger"], def: "Anger trapped by a blocked goal or obstacle.", logic: "Vector: blocked, inward-trapped." },
  { id: "irritability", label: "Irritability", tier: "Vector", type: "trait", v: -0.4, a: 0.5, parents: ["anger"], def: "A low-threshold readiness to anger lacking a specific target.", logic: "A baseline energy state rather than a directed one." },
  { id: "rage", label: "Rage", tier: "Vector", type: "emotion", v: -0.7, a: 0.98, parents: ["anger"], def: "The highest-arousal anger; explosive, bypassing control.", logic: "Vector: peak arousal." },
  { id: "annoyance", label: "Annoyance", tier: "Vector", type: "emotion", v: -0.3, a: 0.35, parents: ["anger"], def: "Mild anger triggered by a specific nuisance.", logic: "Vector: low arousal, specific." },

  { id: "animosity", label: "Animosity", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.55, parents: ["hostility"], def: "Hostility sustained over time as deep-seated ill-will.", logic: "Adds memory and sustained history." },
  { id: "antagonism", label: "Antagonism", tier: "Appraisal", type: "behavior", v: -0.55, a: 0.6, parents: ["hostility"], def: "Hostility expressed as deliberate opposition or provocation.", logic: "Adds a chosen behavioral strategy." },
  { id: "belligerence", label: "Belligerence", tier: "Appraisal", type: "trait", v: -0.6, a: 0.75, parents: ["hostility"], def: "An eager readiness to engage in conflict.", logic: "Adds appraisal of imminent-action readiness." },
  { id: "spite", label: "Spite", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.6, parents: ["hostility"], def: "A desire to hurt or offend, often at cost to oneself.", logic: "Adds the calculation of mutual damage." },
  { id: "exasperation", label: "Exasperation", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.6, parents: ["frustration"], def: "Frustration compounded by time, repetition, depleted patience.", logic: "Requires tracking a timeline of repeated failures." },
  { id: "aggravation", label: "Aggravation", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.55, parents: ["frustration"], def: "Frustration from a worsening situation.", logic: "Requires evaluating a change in severity." },
  { id: "defeatism", label: "Defeatism", tier: "Appraisal", type: "appraisal", v: -0.5, a: 0.25, parents: ["frustration"], def: "Frustration collapsed into premature acceptance of failure.", logic: "Judges the obstacle permanently insurmountable." },
  { id: "peevishness", label: "Peevishness", tier: "Appraisal", type: "trait", v: -0.35, a: 0.4, parents: ["irritability"], def: "Irritability at trivial, petty complaints.", logic: "Judges the trigger as disproportionate." },
  { id: "petulance", label: "Petulance", tier: "Appraisal", type: "trait", v: -0.35, a: 0.45, parents: ["irritability"], def: "Childish, unreasonable impatience.", logic: "Adds appraisal of thwarted entitlement." },
  { id: "irascibility", label: "Irascibility", tier: "Appraisal", type: "trait", v: -0.45, a: 0.5, parents: ["irritability"], def: "Trait-like hot-temperedness; a readiness to snap.", logic: "Shifts from passing state to baseline temperament." },
  { id: "fury", label: "Fury", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.95, parents: ["rage"], def: "Focused rage aimed at a specific target.", logic: "Adds a target-lock to raw rage." },
  { id: "wrath", label: "Wrath", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.9, reg: "literary", parents: ["rage"], def: "Prolonged rage demanding retribution or punishment.", logic: "Adds a moral/punitive appraisal." },
  { id: "frenzy", label: "Frenzy", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.95, parents: ["rage"], def: "Rage with frantic, disorganized activity.", logic: "Adds loss of somatic and cognitive control." },
  { id: "chagrin", label: "Chagrin", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.4, parents: ["annoyance", "disappointment"], def: "Distress mixing annoyance with mild humiliation and disappointment.", logic: "MULTIPLE INHERITANCE: Annoyance (Anger) + Disappointment (Sadness)." },
  { id: "vexation", label: "Vexation", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.45, parents: ["annoyance"], def: "Annoyance creating mental perplexity or minor distress.", logic: "Adds appraisal of cognitive friction." },

  // DEEP ANGER
  { id: "vindictiveness", label: "Vindictiveness", tier: "Social/Moral", type: "trait", v: -0.6, a: 0.6, parents: ["spite"], def: "Spite organized into a sustained quest for revenge.", logic: "Requires executive function and social planning." },
  { id: "embitterment", label: "Embitterment", tier: "Social/Moral", type: "mood", v: -0.6, a: 0.4, parents: ["exasperation"], def: "Exasperation hardened into a worldview of being wronged.", logic: "Situational judgment becomes a permanent stance." },
  { id: "indignation", label: "Indignation", tier: "Social/Moral", type: "emotion", v: -0.5, a: 0.7, parents: ["wrath"], def: "Wrath at a violation of dignity, fairness, or shared morality.", logic: "Requires understanding that a moral law was broken." },
  { id: "umbrage", label: "Umbrage", tier: "Social/Moral", type: "emotion", v: -0.4, a: 0.45, reg: "literary", parents: ["vexation"], def: "Vexation from a perceived slight to one's standing.", logic: "Requires the trigger of disrespected status." },
  { id: "agitation", label: "Agitation", tier: "Somatic/Clinical", type: "disorder", v: -0.5, a: 0.75, reg: "clinical", parents: ["umbrage"], def: "Vexation manifesting as uncontrollable psychomotor restlessness.", logic: "Bypasses cognitive processing; expresses purely as a somatic symptom." },
  { id: "dysphoria", label: "Dysphoria", tier: "Esoteric", type: "mood", v: -0.5, a: 0.4, reg: "clinical", origin: "Ancient Greek", parents: ["agitation"], def: "A profound, generalized unease and dissatisfaction with one's existence.", logic: "Clinical-academic term for a baseline that colors all other experiences." },
  { id: "schadenfreude", label: "Schadenfreude", tier: "Esoteric", type: "emotion", v: 0.2, a: 0.5, reg: "loanword", origin: "German", parents: ["vindictiveness"], def: "Pleasure from witnessing a rival's misfortune.", logic: "Loanword for a micro-state English lacks one word for. Note: register, not depth." },
  { id: "ressentiment", label: "Ressentiment", tier: "Esoteric", type: "emotion", v: -0.6, a: 0.4, reg: "loanword", origin: "French word; developed as a philosophical term by Nietzsche (On the Genealogy of Morals, 1887), elaborated by Max Scheler (Ressentiment, 1912)", parents: ["embitterment"], def: "Reactive hostility and value-inversion born of powerlessness.", logic: "Both kept the French spelling for lacking a precise German equivalent." },
  { id: "menis", label: "Mēnis", tier: "Esoteric", type: "emotion", v: -0.7, a: 0.9, reg: "loanword", origin: "Ancient Greek", parents: ["indignation"], def: "Cosmic, world-altering, unappeasable wrath (the literal first word of the Iliad, Book 1, line 1).", logic: "Literary loanword for anger that reorders the social universe." },
  { id: "pique", label: "Pique", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.5, parents: ["peevishness"], def: "A sudden outburst of anger, especially from wounded pride.", logic: "Transforms peevishness into an acute ego-driven spike." },
  { id: "resentment", label: "Resentment", tier: "Social/Moral", type: "emotion", v: -0.6, a: 0.4, parents: ["animosity", "disappointment"], def: "Bitter indignation at having been treated unfairly.", logic: "MULTIPLE INHERITANCE: Animosity + Disappointment." },
  { id: "bitterness", label: "Bitterness", tier: "Social/Moral", type: "mood", v: -0.7, a: 0.3, parents: ["resentment", "embitterment"], def: "A sharp, persistent, and toxic resentment.", logic: "The mood baseline resulting from chronic resentment." },
  { id: "truculence", label: "Truculence", tier: "Social/Moral", type: "trait", v: -0.6, a: 0.6, parents: ["belligerence"], def: "Aggressive, sullen defiance and destructive hostility.", logic: "Trait-level belligerence without a specific trigger." },

  // ---------------- FEAR ----------------
  { id: "anxiety", label: "Anxiety", tier: "Vector", type: "emotion", v: -0.6, a: 0.6, parents: ["fear"], def: "Future-oriented, generalized fear of an ambiguous threat.", logic: "Vector: future/uncertainty axis." },
  { id: "panic", label: "Panic", tier: "Vector", type: "emotion", v: -0.7, a: 0.95, parents: ["fear"], def: "Acute, immediate, overwhelming fear of a present threat.", logic: "Vector: high arousal, present." },
  { id: "dread", label: "Dread", tier: "Vector", type: "emotion", v: -0.7, a: 0.4, parents: ["fear"], def: "Slow, heavy fear of a certain, approaching threat.", logic: "Vector: low arousal, high certainty." },
  { id: "trepidation", label: "Trepidation", tier: "Vector", type: "emotion", v: -0.5, a: 0.5, parents: ["fear"], def: "Hesitant, vibrating reluctance preceding an action.", logic: "Vector: cautious readiness." },
  { id: "horror", label: "Horror", tier: "Vector", type: "emotion", v: -0.7, a: 0.7, parents: ["fear"], def: "Frozen fear at witnessing a profound violation of safety.", logic: "Vector: aversive witnessing; overlaps Disgust." },

  { id: "worry", label: "Worry", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.5, parents: ["anxiety"], def: "Anxiety in a repetitive loop over a specific outcome.", logic: "Requires simulating future scenarios." },
  { id: "apprehension", label: "Apprehension", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.5, parents: ["anxiety"], def: "Anxiety about an impending evaluation or judgment.", logic: "Adds performance/social vulnerability." },
  { id: "angst", label: "Angst", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.45, reg: "loanword", origin: "German loanword; the existentialist sense traces to Kierkegaard's Danish 'Angest' (The Concept of Anxiety, 1844), later taken up by Heidegger", parents: ["anxiety"], def: "Diffuse, existential anxiety about meaning and freedom.", logic: "The 'threat' is philosophical rather than physical." },
  { id: "alarm", label: "Alarm", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.85, parents: ["panic"], def: "Panic from a sudden realization of danger.", logic: "Requires the real-time shift from safe to unsafe." },
  { id: "hysteria", label: "Hysteria", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.9, parents: ["panic"], def: "Panic with contagious emotional dysregulation.", logic: "Adds group-level threat and lost shared control." },
  { id: "desperation", label: "Desperation", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.8, parents: ["panic"], def: "Panic when all safe options are exhausted.", logic: "Requires evaluating resources and finding them empty." },
  { id: "foreboding", label: "Foreboding", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.4, parents: ["dread"], def: "Dread from a vague, intuitive cue of coming harm.", logic: "Appraises subtle pattern-recognition." },
  { id: "paranoia", label: "Paranoia", tier: "Appraisal", type: "appraisal", v: -0.6, a: 0.6, parents: ["dread"], def: "Dread that threats are intentional, organized, hidden.", logic: "Attributes malevolent agency to others." },
  { id: "fatalism", label: "Fatalism", tier: "Appraisal", type: "appraisal", v: -0.5, a: 0.25, parents: ["dread"], def: "Dread crystallized into powerless acceptance.", logic: "A judgment of zero agency." },
  { id: "wariness", label: "Wariness", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.45, parents: ["trepidation"], def: "Hypervigilance directed at an untrusted stimulus.", logic: "Cognitive state aimed at a specific object." },
  { id: "suspicion", label: "Suspicion", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.5, parents: ["trepidation"], def: "Wariness plus a judgment of hidden deceit.", logic: "Evaluates appearance versus hidden reality." },
  { id: "timidity", label: "Timidity", tier: "Appraisal", type: "trait", v: -0.4, a: 0.35, parents: ["trepidation"], def: "Fear internalized as a persistent trait.", logic: "Appraises the self as subordinate or fragile." },
  { id: "dismay", label: "Dismay", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.55, parents: ["horror"], def: "Horror plus realization of disappointment or lost safety.", logic: "Witnesses an expected positive outcome collapse." },
  { id: "aghast", label: "Aghast", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.7, parents: ["horror"], def: "Frozen shock at a moral or physical violation.", logic: "Appraises a law of decency as shattered." },

  // DEEP FEAR
  { id: "terror", label: "Terror", tier: "Appraisal", type: "emotion", v: -0.9, a: 0.95, parents: ["horror", "panic"], def: "Absolute, extreme fear that overpowers all rational thought.", logic: "MULTIPLE INHERITANCE: Horror + Panic." },
  { id: "phobia", label: "Phobia", tier: "Somatic/Clinical", type: "disorder", v: -0.8, a: 0.8, reg: "clinical", parents: ["terror", "anxiety"], def: "An extreme or irrational pathological fear of a specific trigger.", logic: "Clinical diagnosis of maladaptive terror." },
  { id: "claustrophobia", label: "Claustrophobia", tier: "Somatic/Clinical", type: "disorder", v: -0.8, a: 0.8, reg: "clinical", parents: ["phobia", "panic"], def: "Pathological fear of confined places.", logic: "Specific clinical manifestation of phobia + panic." },
  { id: "cowardice", label: "Cowardice", tier: "Social/Moral", type: "trait", v: -0.6, a: 0.4, parents: ["timidity"], def: "Lack of bravery to endure danger or pain.", logic: "Social/moral judgment of a persistent fear trait." },
  { id: "trauma", label: "Trauma", tier: "Somatic/Clinical", type: "disorder", v: -0.8, a: 0.6, reg: "clinical", parents: ["shock", "terror"], def: "Deeply distressing or disturbing somatic/psychological damage.", logic: "The physiological aftermath of overwhelming shock and terror." },

  // ---------------- SADNESS ----------------
  { id: "grief", label: "Grief", tier: "Vector", type: "emotion", v: -0.8, a: 0.55, parents: ["sadness"], def: "Acute, high-impact sadness at a specific profound loss.", logic: "Vector: acute, specific." },
  { id: "despair", label: "Despair", tier: "Vector", type: "emotion", v: -0.85, a: 0.2, parents: ["sadness"], def: "Collapsed, hopeless sadness; the loss feels absolute.", logic: "Vector: zero hope." },
  { id: "melancholy", label: "Melancholy", tier: "Vector", type: "mood", v: -0.4, a: 0.2, reg: "literary", parents: ["sadness"], def: "Pervasive, diffuse sadness lingering as atmosphere.", logic: "Vector: diffuse, low arousal." },
  { id: "sorrow", label: "Sorrow", tier: "Vector", type: "emotion", v: -0.6, a: 0.4, reg: "literary", parents: ["sadness"], def: "Active, flowing, expressive, outward-facing sadness.", logic: "Vector: expressive." },
  { id: "disappointment", label: "Disappointment", tier: "Vector", type: "emotion", v: -0.4, a: 0.3, parents: ["sadness"], def: "Sadness when anticipation meets failure.", logic: "Vector: halted expectation." },

  { id: "bereavement", label: "Bereavement", tier: "Appraisal", type: "emotion", v: -0.8, a: 0.5, parents: ["grief"], def: "Grief at the loss of a loved one or bond.", logic: "Appraisal of severed attachment." },
  { id: "heartache", label: "Heartache", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.45, parents: ["grief"], def: "Grief from romantic rejection or severed intimacy.", logic: "Adds a specific interpersonal vulnerability." },
  { id: "mourning", label: "Mourning", tier: "Appraisal", type: "behavior", v: -0.6, a: 0.4, parents: ["grief"], def: "Grief expressed through cultural or ritual behavior.", logic: "Transitions internal loss into shared ritual." },
  { id: "anguish", label: "Anguish", tier: "Appraisal", type: "emotion", v: -0.85, a: 0.6, parents: ["despair"], def: "Despair plus excruciating, actively endured pain.", logic: "Evaluates the loss as torturous and inescapable." },
  { id: "resignation", label: "Resignation", tier: "Appraisal", type: "appraisal", v: -0.5, a: 0.15, parents: ["despair"], def: "Despair settled into passive acceptance of defeat.", logic: "A decision to stop fighting the loss." },
  { id: "pessimism", label: "Pessimism", tier: "Appraisal", type: "trait", v: -0.5, a: 0.25, parents: ["despair"], def: "Despair projected onto the future as a prediction.", logic: "Builds a model where future outcomes will fail." },
  { id: "nostalgia", label: "Nostalgia", tier: "Appraisal", type: "emotion", v: 0.1, a: 0.3, origin: "English (Greek roots)", parents: ["melancholy", "fondness"], def: "A fond but painful longing for the past as a lost ideal.", logic: "MULTIPLE INHERITANCE: Melancholy (Sadness) + Fondness (Love)." },
  { id: "ennui", label: "Ennui", tier: "Appraisal", type: "mood", v: -0.3, a: 0.15, reg: "loanword", origin: "French", parents: ["melancholy"], def: "Melancholy from meaningless, unstimulating surroundings.", logic: "An evaluative judgment of one's life structure." },
  { id: "weltschmerz", label: "Weltschmerz", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.25, reg: "loanword", origin: "German; coined by the Romantic author Jean Paul (Johann Paul Friedrich Richter) in his 1827 novel Selina", parents: ["melancholy"], def: "Melancholy that the world can't match the imagined ideal.", logic: "Compares reality against a utopian ideal." },
  { id: "regret", label: "Regret", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.35, parents: ["sorrow"], def: "Sorrow about a specific past choice or missed chance.", logic: "Simulates an alternate timeline." },
  { id: "remorse", label: "Remorse", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.4, parents: ["sorrow"], def: "Regret weighted with moral self-judgment.", logic: "Judges the loss as caused by one's own wrongdoing." },
  { id: "compassion", label: "Compassion", tier: "Appraisal", type: "emotion", v: 0.1, a: 0.4, parents: ["sorrow"], def: "Sorrow resonating with another's suffering.", logic: "Requires the empathic leap; bridges toward Love." },
  { id: "disillusionment", label: "Disillusionment", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.3, parents: ["disappointment"], def: "Disappointment from realizing a belief or ideal is false.", logic: "Dismantles an internal value system." },
  { id: "discouragement", label: "Discouragement", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.3, parents: ["disappointment"], def: "Disappointment that erodes motivation to continue.", logic: "Uses a failure to reduce future drive." },

  // DEEP SADNESS
  { id: "saudade", label: "Saudade", tier: "Esoteric", type: "emotion", v: -0.2, a: 0.3, reg: "loanword", origin: "Portuguese", parents: ["bereavement"], def: "Longing for an absent loved thing that may never return.", logic: "Loanword holding deep love and the permanence of absence." },
  { id: "hiraeth", label: "Hiraeth", tier: "Esoteric", type: "emotion", v: -0.2, a: 0.25, reg: "loanword", origin: "Welsh", parents: ["nostalgia"], def: "Homesickness for a home you can't return to, or that never was.", logic: "Near-synonym of nostalgia from Welsh." },
  { id: "depression", label: "Depression", tier: "Somatic/Clinical", type: "disorder", v: -0.8, a: 0.1, reg: "clinical", parents: ["despair", "melancholy"], def: "A prolonged, pathological state of severe despondency and dejection.", logic: "MULTIPLE INHERITANCE: The clinical collapse of both active despair and passive melancholy." },
  { id: "anhedonia", label: "Anhedonia", tier: "Somatic/Clinical", type: "disorder", v: -0.6, a: 0.0, reg: "clinical", parents: ["depression", "ennui"], def: "The absolute biological inability to feel pleasure.", logic: "The somatic endpoint of depressive withdrawal and ennui." },
  { id: "apathy", label: "Apathy", tier: "Social/Moral", type: "mood", v: -0.2, a: 0.1, parents: ["resignation", "ennui"], def: "A complete lack of interest, enthusiasm, or concern.", logic: "The mood state resulting from active resignation." },
  { id: "lethargy", label: "Lethargy", tier: "Somatic/Clinical", type: "disorder", v: -0.3, a: 0.05, reg: "clinical", parents: ["apathy"], def: "A pathological lack of energy and enthusiasm.", logic: "The physiological manifestation of emotional apathy." },
  { id: "alienation", label: "Alienation", tier: "Social/Moral", type: "appraisal", v: -0.6, a: 0.3, parents: ["angst", "disorientation"], def: "A profound social and moral disconnection from one's community.", logic: "MULTIPLE INHERITANCE: Existential angst combined with the loss of relational anchors." },
  { id: "isolation", label: "Isolation", tier: "Social/Moral", type: "appraisal", v: -0.7, a: 0.2, parents: ["bereavement", "alienation"], def: "The objective or subjective state of being completely alone and disconnected.", logic: "The structural result of severed bonds and social alienation." },

  // ---------------- JOY ----------------
  { id: "elation", label: "Elation", tier: "Vector", type: "emotion", v: 0.85, a: 0.85, parents: ["joy"], def: "Sudden, high-arousal, upward joy from achievement.", logic: "Vector: acute peak." },
  { id: "contentment", label: "Contentment", tier: "Vector", type: "emotion", v: 0.7, a: 0.2, parents: ["joy"], def: "Low-arousal, inward joy of stillness and safety.", logic: "Vector: calm, passive." },
  { id: "exuberance", label: "Exuberance", tier: "Vector", type: "emotion", v: 0.8, a: 0.8, parents: ["joy"], def: "High-energy, outward-radiating, expansive joy.", logic: "Vector: active, expressive." },
  { id: "amusement", label: "Amusement", tier: "Vector", type: "emotion", v: 0.6, a: 0.5, parents: ["joy"], def: "Playful joy from novelty or harmless incongruity.", logic: "Vector: humor, interactive." },
  { id: "relief", label: "Relief", tier: "Vector", type: "emotion", v: 0.5, a: 0.4, parents: ["joy"], def: "Joy from a sudden drop in negative tension.", logic: "Vector: transitional." },

  { id: "pride", label: "Pride", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.6, parents: ["elation"], def: "Elation from appraising success as one's own doing.", logic: "Judges the success as personal agency." },
  { id: "triumph", label: "Triumph", tier: "Appraisal", type: "emotion", v: 0.8, a: 0.8, parents: ["elation"], def: "Elation as victory over an adversary or obstacle.", logic: "Adds conquest and comparative success." },
  { id: "jubilation", label: "Jubilation", tier: "Appraisal", type: "emotion", v: 0.85, a: 0.85, parents: ["elation"], def: "Shared, celebratory, communal elation.", logic: "The victory belongs to the group." },
  { id: "satisfaction", label: "Satisfaction", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.3, parents: ["contentment"], def: "Contentment that a defined need or goal is met.", logic: "Confirms an internal metric is full." },
  { id: "serenity", label: "Serenity", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.15, parents: ["contentment"], def: "Contentment in an environment free of threat.", logic: "Sustained evaluation of environmental safety." },
  { id: "gratitude", label: "Gratitude", tier: "Appraisal", type: "emotion", v: 0.8, a: 0.35, parents: ["contentment"], def: "Contentment from a benevolent gift by another.", logic: "Recognizes a gift and attributes good intent." },
  { id: "enthusiasm", label: "Enthusiasm", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.65, parents: ["exuberance"], def: "Exuberance directed at a rewarding interest or activity.", logic: "Projects positive value onto a subject." },
  { id: "zeal", label: "Zeal", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.7, parents: ["exuberance"], def: "Fierce, committed exuberance toward a cause.", logic: "Adds a moral/purposeful appraisal." },
  { id: "joviality", label: "Joviality", tier: "Appraisal", type: "trait", v: 0.7, a: 0.55, parents: ["exuberance"], def: "Exuberance as social warmth and gregariousness.", logic: "Directs energy into affability." },
  { id: "delight", label: "Delight", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.55, parents: ["amusement"], def: "Amusement at a novel, unexpected, pleasing thing.", logic: "Recognizes something surprisingly good, non-threatening." },
  { id: "glee", label: "Glee", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.6, parents: ["amusement"], def: "Unburdened, slightly mischievous pleasure.", logic: "Evaluates the situation as free of normal rules." },
  { id: "merriment", label: "Merriment", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.55, parents: ["amusement"], def: "Shared, festive, participatory amusement.", logic: "Requires group cohesion and shared humor." },
  { id: "reassurance", label: "Reassurance", tier: "Appraisal", type: "emotion", v: 0.5, a: 0.3, parents: ["relief"], def: "Relief from information that disproves a fear.", logic: "Closes a threat file with new data." },
  { id: "vindication", label: "Vindication", tier: "Appraisal", type: "emotion", v: 0.6, a: 0.5, parents: ["relief"], def: "Relief that a doubted position was proven correct.", logic: "Requires memory of being doubted; restored standing." },

  // DEEP JOY
  { id: "euphoria", label: "Euphoria", tier: "Appraisal", type: "emotion", v: 0.9, a: 0.8, parents: ["elation"], def: "An intense, overwhelming feeling of well-being and happiness.", logic: "The extreme, unfiltered peak of elation." },
  { id: "ecstasy", label: "Ecstasy", tier: "Esoteric", type: "emotion", v: 0.95, a: 0.9, reg: "literary", parents: ["euphoria", "awe"], def: "An overwhelming feeling of great happiness or joyful excitement, often transcending the self.", logic: "MULTIPLE INHERITANCE: Euphoria combined with the ego-dissolving vastness of Awe." },
  { id: "mania", label: "Mania", tier: "Somatic/Clinical", type: "disorder", v: 0.8, a: 1.0, reg: "clinical", parents: ["euphoria", "frenzy"], def: "A pathological state of abnormally elevated arousal, affect, and energy level.", logic: "MULTIPLE INHERITANCE: Euphoria unmoored from cognitive control, crossing into chaotic frenzy." },
  { id: "bliss", label: "Bliss", tier: "Appraisal", type: "emotion", v: 0.9, a: 0.1, parents: ["serenity", "contentment"], def: "Perfect happiness; great, serene joy.", logic: "The ultimate deepening of passive, inward safety." },
  { id: "reverence", label: "Reverence", tier: "Social/Moral", type: "emotion", v: 0.6, a: 0.3, parents: ["awe", "gratitude"], def: "Deep respect for someone or something, often mixed with wonder.", logic: "MULTIPLE INHERITANCE: Awe + Gratitude." },
  { id: "beatitude", label: "Beatitude", tier: "Esoteric", type: "emotion", v: 0.9, a: 0.1, reg: "literary", parents: ["bliss", "reverence"], def: "Supreme blessedness or transcendent happiness.", logic: "Literary/theological term for a morally elevated state of bliss." },
  { id: "nirvana", label: "Nirvana", tier: "Esoteric", type: "emotion", v: 1.0, a: 0.0, reg: "loanword", origin: "Sanskrit", parents: ["bliss"], def: "A transcendent state free from suffering, desire, and sense of self.", logic: "The ultimate philosophical endpoint of absolute contentment and bliss." },

  // ---------------- DISGUST ----------------
  { id: "revulsion", label: "Revulsion", tier: "Vector", type: "emotion", v: -0.7, a: 0.7, parents: ["disgust"], def: "Active, visceral attempt to expel a contaminant.", logic: "Vector: active, physical." },
  { id: "aversion", label: "Aversion", tier: "Vector", type: "emotion", v: -0.4, a: 0.3, parents: ["disgust"], def: "Passive, steady withdrawal or reluctance.", logic: "Vector: passive withdrawal." },
  { id: "contempt", label: "Contempt", tier: "Vector", type: "emotion", v: -0.5, a: 0.4, parents: ["disgust"], def: "Downward disgust treating people as toxic.", logic: "Vector: interpersonal, downward." },
  { id: "repugnance", label: "Repugnance", tier: "Vector", type: "emotion", v: -0.6, a: 0.5, parents: ["disgust"], def: "Disgust at behaviors, concepts, or 'natural order' violations.", logic: "Vector: idea-driven." },

  { id: "squeamishness", label: "Squeamishness", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.5, parents: ["revulsion"], def: "Revulsion at biological vulnerability (gore, textures).", logic: "Categorizes a stimulus as a threat to bodily integrity." },
  { id: "abhorrence", label: "Abhorrence", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.6, parents: ["revulsion"], def: "Revulsion judging the stimulus evil, to be eradicated.", logic: "Adds a destructive moral judgment." },
  { id: "distaste", label: "Distaste", tier: "Appraisal", type: "emotion", v: -0.3, a: 0.25, parents: ["aversion"], def: "Aversion from a misaligned aesthetic or preference.", logic: "Evaluates a violation of taste, not survival." },
  { id: "antipathy", label: "Antipathy", tier: "Appraisal", type: "trait", v: -0.5, a: 0.35, parents: ["aversion"], def: "Sustained opposition to a person or group.", logic: "Assigns a permanent negative characteristic." },
  { id: "disdain", label: "Disdain", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.4, parents: ["contempt"], def: "Contempt grounded in appraised superiority.", logic: "A comparative evaluation of social hierarchy." },
  { id: "scorn", label: "Scorn", tier: "Appraisal", type: "emotion", v: -0.6, a: 0.5, parents: ["contempt"], def: "Contempt judging a target worthless, deserving exclusion.", logic: "Justifies ostracizing the target." },
  { id: "derision", label: "Derision", tier: "Appraisal", type: "behavior", v: -0.5, a: 0.55, parents: ["contempt"], def: "Contempt as active mockery or ridicule.", logic: "Uses an audience and humor to enforce disgust." },
  { id: "loathing", label: "Loathing", tier: "Appraisal", type: "emotion", v: -0.8, a: 0.55, parents: ["repugnance"], def: "Deep, chronic disgust at a target's core nature.", logic: "Judges the entity as fundamentally corrupted." },
  { id: "offense", label: "Offense", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.45, parents: ["repugnance"], def: "Disgust that an agreed norm or boundary was transgressed.", logic: "Evaluates an action against a social contract." },

  // DEEP DISGUST
  { id: "nausea", label: "Nausea", tier: "Somatic/Clinical", type: "disorder", v: -0.7, a: 0.6, reg: "clinical", parents: ["revulsion", "squeamishness"], def: "The physiological urge to vomit.", logic: "The ultimate somatic consequence of biological squeamishness." },
  { id: "mysophobia", label: "Mysophobia", tier: "Somatic/Clinical", type: "disorder", v: -0.8, a: 0.8, reg: "clinical", origin: "Ancient Greek", parents: ["squeamishness", "panic"], def: "Pathological fear of contamination and germs.", logic: "MULTIPLE INHERITANCE: Immune-based disgust converging with panic." },
  { id: "cynicism", label: "Cynicism", tier: "Social/Moral", type: "trait", v: -0.5, a: 0.3, parents: ["disillusionment", "embitterment"], def: "A persistent distrust of others' motives and social ideals.", logic: "MULTIPLE INHERITANCE: The hardened trait born of both Disillusionment and Embitterment." },
  { id: "misanthropy", label: "Misanthropy", tier: "Social/Moral", type: "trait", v: -0.8, a: 0.4, parents: ["cynicism", "loathing"], def: "A generalized dislike, distrust, or contempt for the human species.", logic: "MULTIPLE INHERITANCE: Cynicism scaled up and fueled by deep loathing." },
  { id: "elitism", label: "Elitism", tier: "Social/Moral", type: "trait", v: -0.4, a: 0.3, parents: ["disdain"], def: "The belief that a select group is inherently superior and should rule.", logic: "Disdain formalized into a structural worldview." },
  { id: "snobbery", label: "Snobbery", tier: "Social/Moral", type: "behavior", v: -0.4, a: 0.3, parents: ["elitism"], def: "The behavioral expression of arrogant superiority over those deemed lower class.", logic: "The behavioral execution of elitism." },
  { id: "ostracism", label: "Ostracism", tier: "Social/Moral", type: "behavior", v: -0.6, a: 0.4, parents: ["scorn", "alienation"], def: "Exclusion from a society or group.", logic: "MULTIPLE INHERITANCE: The societal action of scorn that enforces alienation." },
  { id: "xenophobia", label: "Xenophobia", tier: "Social/Moral", type: "trait", v: -0.7, a: 0.6, origin: "Ancient Greek", parents: ["paranoia", "antipathy"], def: "Prejudice against people from other countries or outside groups.", logic: "MULTIPLE INHERITANCE: Paranoia (fear of hidden intent) + Antipathy (sustained opposition)." },

  // ---------------- SURPRISE ----------------
  { id: "startle", label: "Startle", tier: "Vector", type: "emotion", v: 0.0, a: 0.85, parents: ["surprise"], def: "A physical reflex flinch before conscious thought.", logic: "Vector: pure reflex." },
  { id: "shock", label: "Shock", tier: "Vector", type: "emotion", v: -0.2, a: 0.85, parents: ["surprise"], def: "Severe disruption overwhelming processing of reality.", logic: "Vector: high-impact." },
  { id: "astonishment", label: "Astonishment", tier: "Vector", type: "emotion", v: 0.1, a: 0.7, parents: ["surprise"], def: "Cognitive freeze when input contradicts predictions.", logic: "Vector: halting." },
  { id: "amazement", label: "Amazement", tier: "Vector", type: "emotion", v: 0.4, a: 0.7, parents: ["surprise"], def: "Disruption that invites opening up rather than shutting down.", logic: "Vector: expansive." },
  { id: "bewilderment", label: "Bewilderment", tier: "Vector", type: "emotion", v: -0.1, a: 0.5, parents: ["surprise"], def: "Mental friction; can't organize the incoming data.", logic: "Vector: chaotic." },

  { id: "dumbfounded", label: "Dumbfounded", tier: "Appraisal", type: "emotion", v: -0.1, a: 0.7, parents: ["shock"], def: "Shock that disables the language centers.", logic: "Event outside the bounds of normal reality." },
  { id: "flabbergasted", label: "Flabbergasted", tier: "Appraisal", type: "emotion", v: 0.0, a: 0.7, parents: ["shock"], def: "Shock at social absurdity; comedic disbelief.", logic: "A shocking violation of social norms." },
  { id: "appalled", label: "Appalled", tier: "Appraisal", type: "emotion", v: -0.5, a: 0.7, parents: ["shock"], def: "Shock plus a rapid moral judgment.", logic: "Bridges Surprise and Disgust." },
  { id: "incredulity", label: "Incredulity", tier: "Appraisal", type: "emotion", v: -0.1, a: 0.6, parents: ["astonishment"], def: "Astonishment plus active rejection of the stimulus.", logic: "Refuses to accept the data as true." },
  { id: "stupefaction", label: "Stupefaction", tier: "Appraisal", type: "emotion", v: -0.2, a: 0.6, parents: ["astonishment"], def: "Astonishment as paralyzing mental overload.", logic: "Data too massive; executive function shuts down." },
  { id: "epiphany", label: "Epiphany", tier: "Appraisal", type: "appraisal", v: 0.5, a: 0.6, parents: ["astonishment"], def: "Sudden synthesis connecting unrelated ideas.", logic: "Surprise at one's own new mental model." },
  { id: "awe", label: "Awe", tier: "Appraisal", type: "emotion", v: 0.4, a: 0.6, parents: ["amazement"], def: "Amazement at something vastly larger than the self.", logic: "Recognizes vastness; bridges Fear and Joy." },
  { id: "wonder", label: "Wonder", tier: "Appraisal", type: "emotion", v: 0.5, a: 0.5, parents: ["amazement"], def: "Amazement at an inviting, unsolved mystery.", logic: "Something to explore rather than fear." },
  { id: "marvel", label: "Marvel", tier: "Appraisal", type: "emotion", v: 0.5, a: 0.55, parents: ["amazement"], def: "Amazement at exceptional skill, beauty, or creation.", logic: "Evaluates something as unexpectedly masterful." },
  { id: "perplexity", label: "Perplexity", tier: "Appraisal", type: "emotion", v: -0.1, a: 0.45, parents: ["bewilderment"], def: "Bewilderment focused on a specific puzzle.", logic: "Engages executive function to solve it." },
  { id: "disorientation", label: "Disorientation", tier: "Appraisal", type: "emotion", v: -0.3, a: 0.5, parents: ["bewilderment"], def: "Loss of spatial, temporal, or relational anchors.", logic: "Internal map no longer matches reality." },
  { id: "mystification", label: "Mystification", tier: "Appraisal", type: "emotion", v: -0.1, a: 0.45, parents: ["bewilderment"], def: "Bewilderment judged as intentionally obscured.", logic: "Source seen as deceptive or unknowable." },

  // DEEP SURPRISE
  { id: "revelation", label: "Revelation", tier: "Social/Moral", type: "appraisal", v: 0.6, a: 0.7, parents: ["epiphany", "awe"], def: "A surprising and previously unknown fact made known in a dramatic way.", logic: "MULTIPLE INHERITANCE: The intellectual shock of an epiphany scaled to the vastness of awe." },

  // ---------------- LOVE ----------------
  { id: "affection", label: "Affection", tier: "Vector", type: "emotion", v: 0.7, a: 0.3, parents: ["love"], def: "Warm, steady regard and desire for proximity.", logic: "Vector: calm, steady." },
  { id: "passion", label: "Passion", tier: "Vector", type: "emotion", v: 0.7, a: 0.85, parents: ["love"], def: "Hot, urgent drive for merger with a specific target.", logic: "Vector: high arousal." },
  { id: "devotion", label: "Devotion", tier: "Vector", type: "emotion", v: 0.7, a: 0.45, parents: ["love"], def: "Anchored, committed, self-sacrificing attachment.", logic: "Vector: stable, long-term." },
  { id: "tenderness", label: "Tenderness", tier: "Vector", type: "emotion", v: 0.7, a: 0.3, parents: ["love"], def: "Gentle, protective attachment triggered by vulnerability.", logic: "Vector: protective." },
  { id: "infatuation", label: "Infatuation", tier: "Vector", type: "emotion", v: 0.6, a: 0.8, parents: ["love"], def: "Sudden, obsessive spike at an idealized target.", logic: "Vector: chaotic, concentrated." },

  { id: "fondness", label: "Fondness", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.3, parents: ["affection"], def: "Affection compounded by memory and shared time.", logic: "Judges shared history as positive. 2nd parent of Nostalgia." },
  { id: "camaraderie", label: "Camaraderie", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.5, parents: ["affection"], def: "Affection in shared struggle among equals.", logic: "Peer-level equality and mutual goal." },
  { id: "endearment", label: "Endearment", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.35, parents: ["affection"], def: "Affection triggered by a quirk or unique trait.", logic: "A flaw judged to make the target more lovable." },
  { id: "lust", label: "Lust", tier: "Appraisal", type: "emotion", v: 0.5, a: 0.85, parents: ["passion"], def: "Passion as physical, sexual drive.", logic: "Categorizes the craving as a reproductive appetite." },
  { id: "romance", label: "Romance", tier: "Appraisal", type: "emotion", v: 0.7, a: 0.65, parents: ["passion"], def: "Passion elevated by idealization and narrative.", logic: "Projects a poetic script onto the relationship." },
  { id: "yearning", label: "Yearning", tier: "Appraisal", type: "emotion", v: 0.2, a: 0.55, parents: ["passion"], def: "Passion halted by distance or unavailability.", logic: "Craving plus the target being unreachable." },
  { id: "loyalty", label: "Loyalty", tier: "Appraisal", type: "trait", v: 0.6, a: 0.4, parents: ["devotion"], def: "Devotion formalized as moral allegiance.", logic: "Choice to stay attached despite better options." },
  { id: "adoration", label: "Adoration", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.55, parents: ["devotion"], def: "Devotion placing the target above the self.", logic: "A hierarchical judgment; a pedestal." },
  { id: "fidelity", label: "Fidelity", tier: "Appraisal", type: "trait", v: 0.6, a: 0.35, parents: ["devotion"], def: "Devotion honoring a vow over time.", logic: "Sustained choice to honor a past agreement." },
  { id: "nurturance", label: "Nurturance", tier: "Appraisal", type: "behavior", v: 0.7, a: 0.4, parents: ["tenderness"], def: "Active fostering of another's growth and well-being.", logic: "Assigns oneself the caregiver role." },
  { id: "cherishing", label: "Cherishing", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.35, parents: ["tenderness"], def: "Tenderness plus preciousness and the fleeting nature of time.", logic: "Recognizes the target as valuable and irreplaceable." },
  { id: "altruism", label: "Altruism", tier: "Appraisal", type: "trait", v: 0.6, a: 0.4, parents: ["tenderness"], def: "Prioritizing another's needs entirely above one's own.", logic: "Self-interest downgraded to elevate another." },
  { id: "captivation", label: "Captivation", tier: "Appraisal", type: "emotion", v: 0.6, a: 0.6, parents: ["infatuation"], def: "Being mentally held or charmed by a target's traits.", logic: "The target commands total attention." },
  { id: "fixation", label: "Fixation", tier: "Appraisal", type: "appraisal", v: 0.2, a: 0.6, parents: ["infatuation"], def: "Infatuation as loss of control; can't shift focus.", logic: "Metacognitive realization of being stuck." },
  { id: "idolatry", label: "Idolatry", tier: "Appraisal", type: "appraisal", v: 0.4, a: 0.55, parents: ["infatuation"], def: "The target stripped of flaws and worshipped.", logic: "Filters out negatives to keep a perfect image." },

  // DEEP LOVE
  { id: "possessiveness", label: "Possessiveness", tier: "Social/Moral", type: "behavior", v: -0.3, a: 0.6, parents: ["fixation"], def: "The demanding desire to own or exclusively control a target.", logic: "Fixation translated into an interpersonal control mechanism." },
  { id: "jealousy", label: "Jealousy", tier: "Social/Moral", type: "emotion", v: -0.6, a: 0.7, parents: ["possessiveness", "anxiety"], def: "Fierce protectiveness or suspicion of a rival regarding one's attachments.", logic: "MULTIPLE INHERITANCE: Possessiveness threatened by Fear of loss." },
  { id: "envy", label: "Envy", tier: "Social/Moral", type: "emotion", v: -0.6, a: 0.5, parents: ["jealousy", "resentment"], def: "A feeling of discontented or resentful longing aroused by someone else's possessions, qualities, or luck.", logic: "MULTIPLE INHERITANCE: The resentment of lacking what someone else possesses." },
  { id: "codependency", label: "Codependency", tier: "Somatic/Clinical", type: "disorder", v: -0.5, a: 0.6, reg: "clinical", parents: ["nurturance", "anxiety"], def: "Excessive emotional or psychological reliance on a partner, often requiring support for an illness or addiction.", logic: "MULTIPLE INHERITANCE: Nurturance deeply corrupted by anxious attachment." },
  { id: "eros", label: "Eros", tier: "Esoteric", type: "emotion", v: 0.8, a: 0.9, reg: "literary", origin: "Ancient Greek", parents: ["lust", "romance"], def: "Passionate, romantic, and sexual love.", logic: "MULTIPLE INHERITANCE: The philosophical synthesis of raw lust and narrative romance." },
  { id: "agape", label: "Agape", tier: "Esoteric", type: "emotion", v: 0.9, a: 0.2, reg: "literary", origin: "Ancient Greek", parents: ["altruism", "devotion"], def: "Unconditional, self-sacrificing, and universal protective love.", logic: "MULTIPLE INHERITANCE: The theological pinnacle of altruistic devotion." },
  { id: "philia", label: "Philia", tier: "Esoteric", type: "emotion", v: 0.8, a: 0.4, reg: "literary", origin: "Ancient Greek", parents: ["camaraderie", "fondness"], def: "Deep, affectionate, non-romantic brotherly love.", logic: "MULTIPLE INHERITANCE: The classical synthesis of shared struggle and long-term fondness." },
  { id: "storge", label: "Storge", tier: "Esoteric", type: "emotion", v: 0.7, a: 0.3, reg: "literary", origin: "Ancient Greek", parents: ["tenderness", "fondness"], def: "Natural, familial empathy and affection, like that of parents for offspring.", logic: "MULTIPLE INHERITANCE: The protective tenderness of family combined with baseline fondness." },

  // ---------------- ANTICIPATION ----------------
  { id: "curiosity", label: "Curiosity", tier: "Vector", type: "emotion", v: 0.4, a: 0.55, parents: ["anticipation"], def: "Active, exploratory drive to acquire novel information.", logic: "Vector: active seeking." },
  { id: "expectancy", label: "Expectancy", tier: "Vector", type: "emotion", v: 0.2, a: 0.4, parents: ["anticipation"], def: "Passive waiting on a probable future event.", logic: "Vector: temporal, passive." },
  { id: "eagerness", label: "Eagerness", tier: "Vector", type: "emotion", v: 0.5, a: 0.7, parents: ["anticipation"], def: "Forward-leaning readiness to act or receive reward.", logic: "Vector: high readiness." },
  { id: "fascination", label: "Fascination", tier: "Vector", type: "emotion", v: 0.5, a: 0.6, parents: ["anticipation"], def: "Hyper-focused lock-on to a stimulating target.", logic: "Vector: narrowing." },
  { id: "vigilance", label: "Vigilance", tier: "Vector", type: "emotion", v: 0.0, a: 0.6, parents: ["anticipation"], def: "Cautious scanning readiness to detect cues.", logic: "Vector: scanning." },

  { id: "intrigue", label: "Intrigue", tier: "Appraisal", type: "emotion", v: 0.4, a: 0.55, parents: ["curiosity"], def: "Curiosity at a puzzle, secret, or hidden motive.", logic: "Stimulus seen as deliberately obscured." },
  { id: "inquisitiveness", label: "Inquisitiveness", tier: "Appraisal", type: "trait", v: 0.4, a: 0.5, parents: ["curiosity"], def: "Curiosity as a strategic habit of probing.", logic: "Plans how to extract specific data." },
  { id: "scrutiny", label: "Scrutiny", tier: "Appraisal", type: "behavior", v: 0.0, a: 0.5, parents: ["curiosity"], def: "Curiosity as deep, critical examination for flaws.", logic: "Borderline under the Affective Dependency Test; tagged behavior." },
  { id: "hope", label: "Hope", tier: "Appraisal", type: "emotion", v: 0.5, a: 0.4, parents: ["expectancy"], def: "Expectancy of a desired but uncertain outcome.", logic: "A gap between probability and desire, chosen positive." },
  { id: "presumption", label: "Presumption", tier: "Appraisal", type: "appraisal", v: 0.1, a: 0.35, parents: ["expectancy"], def: "Expectancy from entitlement or assumed certainty.", logic: "Assumes a guarantee, closing alternatives." },
  { id: "suspense", label: "Suspense", tier: "Appraisal", type: "emotion", v: 0.0, a: 0.6, parents: ["expectancy"], def: "Expectancy held in prolonged, unresolved tension.", logic: "Nervous system paused on a binary outcome." },
  { id: "impatience", label: "Impatience", tier: "Appraisal", type: "emotion", v: -0.2, a: 0.6, parents: ["eagerness"], def: "Eagerness plus a timeline judged too slow.", logic: "Compares time's speed against internal drive." },
  { id: "ambition", label: "Ambition", tier: "Appraisal", type: "trait", v: 0.4, a: 0.6, parents: ["eagerness"], def: "Eagerness toward long-term achievement or status.", logic: "Projects energy onto a structural future goal." },
  { id: "craving", label: "Craving", tier: "Appraisal", type: "emotion", v: 0.1, a: 0.7, parents: ["eagerness"], def: "Eagerness at a specific deficit needing fulfillment.", logic: "Identifies a precise missing piece to consume." },
  { id: "engrossment", label: "Engrossment", tier: "Appraisal", type: "emotion", v: 0.4, a: 0.5, parents: ["fascination"], def: "Fascination as total immersion, filtering the world out.", logic: "Deems the rest of the world irrelevant." },
  { id: "enchantment", label: "Enchantment", tier: "Appraisal", type: "emotion", v: 0.6, a: 0.55, parents: ["fascination"], def: "Fascination plus magical, boundary-breaking charm.", logic: "Suspends normal critical judgment." },
  { id: "preoccupation", label: "Preoccupation", tier: "Appraisal", type: "appraisal", v: 0.0, a: 0.45, parents: ["fascination"], def: "An involuntary cognitive loop on one subject.", logic: "One thought overrides all other mental tasks." },
  { id: "caution", label: "Caution", tier: "Appraisal", type: "appraisal", v: 0.0, a: 0.45, parents: ["vigilance"], def: "Vigilance applying a brake before acting.", logic: "Calculates the probability of failure first." },
  { id: "attentiveness", label: "Attentiveness", tier: "Appraisal", type: "trait", v: 0.2, a: 0.45, parents: ["vigilance"], def: "Vigilance as careful, sustained, accurate recording.", logic: "Target judged as requiring deliberate attention." },

  // DEEP ANTICIPATION
  { id: "compulsion", label: "Compulsion", tier: "Somatic/Clinical", type: "behavior", v: -0.4, a: 0.7, reg: "clinical", parents: ["craving", "fixation"], def: "An irresistible urge to behave in a certain way, especially against one's conscious wishes.", logic: "MULTIPLE INHERITANCE: The behavioral manifestation of intense craving married to mental fixation." },
  { id: "addiction", label: "Addiction", tier: "Somatic/Clinical", type: "disorder", v: -0.6, a: 0.8, reg: "clinical", parents: ["compulsion"], def: "A biopsychosocial disorder characterized by compulsive engagement in rewarding stimuli despite adverse consequences.", logic: "The clinical and structural pathology resulting from unchecked compulsion." },
  { id: "wanderlust", label: "Wanderlust", tier: "Social/Moral", type: "trait", v: 0.6, a: 0.5, reg: "loanword", origin: "German", parents: ["curiosity", "yearning"], def: "A strong, innate desire to rove or travel about.", logic: "MULTIPLE INHERITANCE: Active curiosity fused with the deep emotional ache of yearning." },
  { id: "apophenia", label: "Apophenia", tier: "Somatic/Clinical", type: "appraisal", v: -0.3, a: 0.6, reg: "clinical", origin: "Ancient Greek", parents: ["paranoia", "mystification"], def: "The tendency to perceive meaningful connections between unrelated things.", logic: "MULTIPLE INHERITANCE: The cognitive misfiring underlying both paranoia and mystified searching." },
  { id: "equanimity", label: "Equanimity", tier: "Social/Moral", type: "trait", v: 0.6, a: 0.1, parents: ["serenity", "resignation"], def: "Mental calmness, composure, and evenness of temper, especially in a difficult situation.", logic: "MULTIPLE INHERITANCE: A stable blend of serene peace and the accepted surrender of resignation." },
  { id: "ataraxia", label: "Ataraxia", tier: "Esoteric", type: "mood", v: 0.8, a: 0.0, reg: "literary", origin: "Ancient Greek", parents: ["serenity", "equanimity"], def: "A state of serene calmness; untroubled mind.", logic: "MULTIPLE INHERITANCE: The ultimate philosophical baseline of sustained equanimity and serenity." },

  // ---------------- PROPOSED ADDITIONS — self-conscious cluster + gaps (review placements) ----------------
  { id: "hatred", label: "Hatred", tier: "Social/Moral", type: "emotion", v: -0.85, a: 0.55, parents: ["loathing", "animosity"], def: "Intense, enduring hostility and disgust toward a target.", logic: "MULTIPLE INHERITANCE: sustained animosity (Anger) fused with deep loathing (Disgust)." },
  { id: "loneliness", label: "Loneliness", tier: "Social/Moral", type: "emotion", v: -0.6, a: 0.3, parents: ["isolation"], def: "The painful felt experience of social disconnection.", logic: "The felt emotion of the isolation state (isolation = condition; loneliness = the ache)." },
  { id: "shame", label: "Shame", tier: "Social/Moral", type: "emotion", v: -0.7, a: 0.45, parents: ["contempt", "despair"], def: "A painful, global negative evaluation of the entire self.", logic: "MULTIPLE INHERITANCE: self-directed contempt collapsing toward despair; the self becomes the bad object." },
  { id: "guilt", label: "Guilt", tier: "Social/Moral", type: "emotion", v: -0.5, a: 0.45, parents: ["remorse"], def: "Painful self-evaluation focused on a specific wrongful act.", logic: "Guiding principle (Tangney & Dearing, 2002): guilt targets the act ('I did a bad thing'); shame targets the self ('I am bad')." },
  { id: "embarrassment", label: "Embarrassment", tier: "Appraisal", type: "emotion", v: -0.4, a: 0.55, parents: ["shame", "apprehension"], def: "Acute, mild self-consciousness from a social mishap before an audience.", logic: "MULTIPLE INHERITANCE: a light, situational shame triggered by social-evaluative exposure." },
  { id: "humiliation", label: "Humiliation", tier: "Social/Moral", type: "emotion", v: -0.75, a: 0.5, parents: ["shame", "scorn"], def: "The degradation of being forcibly lowered in others' eyes.", logic: "MULTIPLE INHERITANCE: shame inflicted from outside via others' scorn." },

  // ---------------- FEELINGS WHEEL PATCH — BATCH 1 ----------------
  // ---------- HAPPY / JOY ----------
  { id: "playfulness", label: "Playfulness", tier: "Vector", type: "emotion", v: 0.65, a: 0.55, parents: ["amusement", "joy"], def: "Light, exploratory joy expressed through fun, teasing, or imaginative interaction.", logic: "Covers the wheel term 'Playful'; joy made interactive through amusement." },
  { id: "sensual_arousal", label: "Sensual Arousal", tier: "Somatic/Clinical", type: "appraisal", v: 0.2, a: 0.85, parents: ["playfulness", "passion"], def: "Heightened bodily and emotional activation, often experienced as energized readiness or sensual aliveness.", logic: "Covers the wheel term 'Aroused'; included as affective activation rather than physiological measurement alone." },
  { id: "cheekiness", label: "Cheekiness", tier: "Appraisal", type: "trait", v: 0.45, a: 0.55, parents: ["playfulness"], def: "Playful irreverence that lightly tests boundaries without serious hostility.", logic: "A social flavor of playfulness; teasing energy with low threat." },
  { id: "freedom", label: "Freedom", tier: "Appraisal", type: "appraisal", v: 0.65, a: 0.35, parents: ["relief", "contentment"], def: "The felt sense of being unburdened, unconstrained, or released from pressure.", logic: "Covers the wheel term 'Free'; relief from constraint stabilizing into contented openness." },
  { id: "success", label: "Success", tier: "Appraisal", type: "appraisal", v: 0.75, a: 0.55, parents: ["pride", "satisfaction"], def: "Positive self-evaluation that a meaningful goal has been achieved.", logic: "Covers the wheel term 'Successful'; achievement appraisal that often produces pride and satisfaction." },
  { id: "courage", label: "Courage", tier: "Social/Moral", type: "trait", v: 0.55, a: 0.55, parents: ["hope", "trepidation"], def: "Readiness to act despite fear, risk, or uncertainty.", logic: "Covers the wheel term 'Courageous'; fear remains present, but hope and agency override avoidance." },
  { id: "confidence", label: "Confidence", tier: "Social/Moral", type: "trait", v: 0.65, a: 0.45, parents: ["pride", "courage"], def: "A stable sense of capability, adequacy, and readiness to act.", logic: "Covers the wheel term 'Confident'; pride in ability supported by courage to act under uncertainty." },
  { id: "acceptance", label: "Acceptance", tier: "Social/Moral", type: "appraisal", v: 0.65, a: 0.25, parents: ["contentment", "love"], def: "The felt sense of being received, included, or allowed to belong as one is.", logic: "Covers the wheel term 'Accepted'; belonging appraisal grounded in attachment security." },
  { id: "respect", label: "Respect", tier: "Social/Moral", type: "appraisal", v: 0.65, a: 0.35, parents: ["acceptance", "reverence"], def: "Recognition of worth, dignity, or standing in oneself or another.", logic: "Covers the wheel term 'Respected'; a social valuation that can be warm like acceptance or elevated like reverence." },
  { id: "valuedness", label: "Feeling Valued", tier: "Social/Moral", type: "appraisal", v: 0.7, a: 0.3, parents: ["acceptance", "respect"], def: "The felt confirmation that one's presence, contribution, or worth matters to another person or group.", logic: "Covers the wheel term 'Valued'; acceptance plus explicit recognition of worth." },
  { id: "empowerment", label: "Empowerment", tier: "Social/Moral", type: "appraisal", v: 0.7, a: 0.55, parents: ["confidence", "hope"], def: "The felt sense of having capacity, permission, and agency to act.", logic: "Covers the wheel term 'Powerful' as positive agency rather than dominance." },
  { id: "creativity", label: "Creativity", tier: "Appraisal", type: "trait", v: 0.6, a: 0.5, parents: ["curiosity", "playfulness"], def: "A generative state of openness, exploration, and novel association.", logic: "Covers the wheel term 'Creative'; included as affective creative aliveness rather than skill alone." },
  { id: "peacefulness", label: "Peacefulness", tier: "Vector", type: "mood", v: 0.7, a: 0.15, parents: ["serenity", "contentment"], def: "A calm, settled state of low threat and inner quiet.", logic: "Covers the wheel term 'Peaceful'; serenity and contentment stabilized into an everyday mood." },
  { id: "lovingness", label: "Lovingness", tier: "Appraisal", type: "emotion", v: 0.8, a: 0.35, parents: ["love", "tenderness"], def: "Warm affectionate orientation toward another, marked by care and goodwill.", logic: "Covers the wheel term 'Loving'; a felt expression of love made gentle through tenderness." },
  { id: "thankfulness", label: "Thankfulness", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.3, parents: ["gratitude"], def: "Warm appreciation for benefit, kindness, or relief received.", logic: "Covers the wheel term 'Thankful' as the everyday expression of gratitude." },
  { id: "trust", label: "Trust", tier: "Vector", type: "emotion", v: 0.6, a: 0.25, parents: ["love", "relief"], def: "A felt expectation of safety, reliability, or benevolent intent.", logic: "Covers the wheel term 'Trusting'; attachment plus reduced threat permits closeness." },
  { id: "vulnerability", label: "Vulnerability", tier: "Vector", type: "emotion", v: -0.35, a: 0.35, parents: ["fear", "tenderness"], def: "The felt state of being open to harm, judgment, need, or emotional injury.", logic: "Covers the wheel term 'Vulnerable'; fear of harm combined with attachment openness." },
  { id: "sensitivity", label: "Sensitivity", tier: "Appraisal", type: "trait", v: 0.2, a: 0.35, parents: ["tenderness", "vulnerability"], def: "Heightened responsiveness to subtle emotional cues, needs, or wounds.", logic: "Covers the wheel term 'Sensitive'; can be positive attunement or exposed vulnerability." },
  { id: "intimacy", label: "Intimacy", tier: "Social/Moral", type: "emotion", v: 0.75, a: 0.35, parents: ["trust", "affection"], def: "Close emotional connection marked by safety, mutual knowledge, and openness.", logic: "Covers the wheel term 'Intimate'; affection becomes deep closeness when trust permits exposure." },
  { id: "optimism", label: "Optimism", tier: "Appraisal", type: "trait", v: 0.55, a: 0.4, parents: ["hope"], def: "A tendency to expect favorable outcomes or interpret uncertainty positively.", logic: "Covers the wheel term 'Optimistic'; hope generalized into a future-facing trait." },
  { id: "inspiration", label: "Inspiration", tier: "Appraisal", type: "emotion", v: 0.75, a: 0.65, parents: ["awe", "enthusiasm"], def: "Energized uplift from encountering an idea, model, beauty, or possibility that calls one forward.", logic: "Covers the wheel term 'Inspired'; awe opens the horizon, enthusiasm converts it into action energy." },
  // ---------- SURPRISED ----------
  { id: "excitement", label: "Excitement", tier: "Vector", type: "emotion", v: 0.65, a: 0.8, parents: ["anticipation", "joy"], def: "High-arousal positive anticipation of something desirable or stimulating.", logic: "Covers the wheel term 'Excited'; joyful reward expectation plus anticipatory readiness." },
  { id: "energy", label: "Energy", tier: "Somatic/Clinical", type: "mood", v: 0.5, a: 0.75, parents: ["excitement", "exuberance"], def: "A felt state of vitality, activation, and readiness to move or act.", logic: "Covers the wheel term 'Energetic' as affective vitality rather than physical capacity alone." },
  { id: "confusion", label: "Confusion", tier: "Vector", type: "emotion", v: -0.15, a: 0.45, parents: ["bewilderment"], def: "A state of not being able to organize, interpret, or decide among competing meanings.", logic: "Covers the wheel term 'Confused'; everyday parent-level term for bewilderment and perplexity." },
  // ---------- BAD / LOW-RESOURCE STATES ----------
  { id: "tiredness", label: "Tiredness", tier: "Somatic/Clinical", type: "mood", v: -0.25, a: 0.15, parents: ["apathy"], def: "A low-energy state of needing rest, often coloring emotional response with reduced capacity.", logic: "Covers the wheel term 'Tired'; low activation that often co-occurs with apathy or depleted motivation." },
  { id: "sleepiness", label: "Sleepiness", tier: "Somatic/Clinical", type: "mood", v: -0.2, a: 0.05, parents: ["tiredness"], def: "Drowsy low arousal with a felt pull toward sleep.", logic: "Covers the wheel term 'Sleepy'; somatic specialization of tiredness." },
  { id: "unfocused", label: "Unfocused", tier: "Appraisal", type: "appraisal", v: -0.25, a: 0.25, parents: ["tiredness", "confusion"], def: "Difficulty sustaining attention or organizing thought into a clear target.", logic: "Covers the wheel term 'Unfocused'; low energy plus cognitive disorganization." },
  { id: "stress", label: "Stress", tier: "Vector", type: "mood", v: -0.45, a: 0.65, parents: ["anxiety", "frustration"], def: "A strained state of demand exceeding perceived resources.", logic: "Covers the wheel term 'Stressed'; anxious threat appraisal plus frustrated capacity limits." },
  { id: "overwhelm", label: "Overwhelm", tier: "Appraisal", type: "emotion", v: -0.55, a: 0.75, parents: ["stress", "shock"], def: "Distress from perceiving too much input, demand, or intensity to process or control.", logic: "Covers the wheel term 'Overwhelmed'; stress crosses into processing overload." },
  { id: "loss_of_control", label: "Out of Control", tier: "Appraisal", type: "appraisal", v: -0.6, a: 0.75, parents: ["overwhelm", "panic"], def: "The felt appraisal that one's actions, surroundings, or emotions can no longer be regulated.", logic: "Covers the wheel term 'Out of Control'; overwhelm plus panic-level control failure." },
  { id: "busyness", label: "Busyness", tier: "Appraisal", type: "appraisal", v: -0.15, a: 0.55, parents: ["stress"], def: "A crowded, high-demand state of too many tasks competing for attention.", logic: "Covers the wheel term 'Busy' as felt task-pressure, not mere calendar density." },
  { id: "pressure", label: "Pressure", tier: "Appraisal", type: "appraisal", v: -0.35, a: 0.65, parents: ["stress"], def: "The felt demand to perform, decide, or respond under constraint.", logic: "Covers the wheel term 'Pressured'; stress with an explicit external or internal demand vector." },
  { id: "hurry", label: "Hurry", tier: "Appraisal", type: "behavior", v: -0.25, a: 0.65, parents: ["pressure", "impatience"], def: "Time-pressured urgency that pushes action faster than calm judgment would choose.", logic: "Covers the wheel term 'Rushed'; pressure plus impatience expressed behaviorally." },
  { id: "boredom", label: "Boredom", tier: "Vector", type: "mood", v: -0.25, a: 0.15, parents: ["ennui", "apathy"], def: "Low-arousal dissatisfaction from under-stimulation or lack of meaningful engagement.", logic: "Covers the wheel term 'Bored'; everyday version of ennui overlapping with apathy." },
  { id: "indifference", label: "Indifference", tier: "Appraisal", type: "mood", v: -0.1, a: 0.1, parents: ["apathy"], def: "A cool lack of preference, concern, or emotional investment.", logic: "Covers the wheel term 'Indifferent'; apathy narrowed to neutral non-investment." },
  // ---------- FEARFUL ----------
  { id: "scared", label: "Scared", tier: "Vector", type: "emotion", v: -0.65, a: 0.75, parents: ["fear"], def: "Plain, immediate fear in response to perceived danger or threat.", logic: "Covers the wheel term 'Scared' as common counseling-wheel language for fear." },
  { id: "helplessness", label: "Helplessness", tier: "Appraisal", type: "appraisal", v: -0.75, a: 0.35, parents: ["despair", "fear"], def: "The felt appraisal that one lacks the ability, support, or means to change a threatening situation.", logic: "Covers the wheel term 'Helpless'; fear plus despairing lack of agency." },
  { id: "fright", label: "Fright", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.85, parents: ["scared", "startle"], def: "Sudden acute fear, often triggered by surprise or immediate danger.", logic: "Covers the wheel term 'Frightened'; scared affect plus startle physiology." },
  { id: "insecurity", label: "Insecurity", tier: "Social/Moral", type: "appraisal", v: -0.5, a: 0.45, parents: ["anxiety", "shame"], def: "Unstable self-safety marked by doubt about adequacy, belonging, or being valued.", logic: "Covers the wheel term 'Insecure'; anxiety about evaluation plus shame-based self-doubt." },
  { id: "inadequacy", label: "Inadequacy", tier: "Social/Moral", type: "appraisal", v: -0.6, a: 0.35, parents: ["insecurity", "shame"], def: "The painful appraisal that one is not sufficient, capable, or acceptable enough.", logic: "Covers the wheel term 'Inadequate'; insecurity focused specifically on perceived insufficiency." },
  { id: "inferiority", label: "Inferiority", tier: "Social/Moral", type: "appraisal", v: -0.6, a: 0.35, parents: ["inadequacy"], def: "The appraisal of being lower in worth, ability, or standing than others.", logic: "Covers the wheel term 'Inferior'; inadequacy made comparative and hierarchical." },
  { id: "weakness", label: "Weakness", tier: "Social/Moral", type: "appraisal", v: -0.55, a: 0.3, parents: ["helplessness", "inadequacy"], def: "The felt appraisal of lacking strength, resilience, or power to meet a demand.", logic: "Covers the wheel term 'Weak'; helplessness interpreted through self-inadequacy." },
  { id: "worthlessness", label: "Worthlessness", tier: "Social/Moral", type: "appraisal", v: -0.85, a: 0.2, parents: ["shame", "despair"], def: "The painful global appraisal that the self has no value.", logic: "Covers the wheel term 'Worthless'; severe shame collapsing into despair." },
  { id: "insignificance", label: "Insignificance", tier: "Social/Moral", type: "appraisal", v: -0.65, a: 0.2, parents: ["worthlessness", "alienation"], def: "The felt appraisal of not mattering or having no meaningful place in a larger whole.", logic: "Covers the wheel term 'Insignificant'; worthlessness combined with social or existential disconnection." },
  { id: "rejection", label: "Rejection", tier: "Social/Moral", type: "emotion", v: -0.65, a: 0.45, parents: ["alienation", "sadness"], def: "Pain from being refused, unwanted, or pushed away by a person or group.", logic: "Covers the wheel term 'Rejected'; sadness from lost belonging plus alienation from the rejecting source." },
  { id: "exclusion", label: "Exclusion", tier: "Social/Moral", type: "appraisal", v: -0.6, a: 0.35, parents: ["rejection", "ostracism"], def: "The state or felt experience of being left out of a group, opportunity, or shared space.", logic: "Covers the wheel term 'Excluded'; rejection made structural or group-based." },
  { id: "persecution", label: "Persecution", tier: "Social/Moral", type: "appraisal", v: -0.75, a: 0.6, parents: ["rejection", "paranoia"], def: "The felt appraisal of being targeted, harassed, or oppressed by hostile others.", logic: "Covers the wheel term 'Persecuted'; rejection interpreted through threat and hostile agency." },
  { id: "threatened", label: "Threatened", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.7, parents: ["fear"], def: "Fear organized around a perceived danger to safety, standing, or well-being.", logic: "Covers the wheel term 'Threatened'; the appraisal form of fear." },
  { id: "nervousness", label: "Nervousness", tier: "Appraisal", type: "emotion", v: -0.45, a: 0.6, parents: ["anxiety", "trepidation"], def: "Uneasy anticipatory activation before uncertain performance, exposure, or risk.", logic: "Covers the wheel term 'Nervous'; anxiety plus hesitant readiness." },
  { id: "exposure", label: "Feeling Exposed", tier: "Social/Moral", type: "appraisal", v: -0.45, a: 0.55, parents: ["vulnerability", "apprehension"], def: "The felt state of being visible, revealed, or unprotected before possible judgment or harm.", logic: "Covers the wheel term 'Exposed'; vulnerability plus social-evaluative apprehension." },
  // ---------- ANGRY ----------
  { id: "letdown", label: "Letdown", tier: "Appraisal", type: "emotion", v: -0.45, a: 0.3, parents: ["disappointment"], def: "Disappointment caused by someone or something failing an expectation.", logic: "Covers the wheel term 'Let Down'; disappointment with a clearer social or expectancy-violation source." },
  { id: "violation", label: "Violation", tier: "Social/Moral", type: "emotion", v: -0.7, a: 0.65, parents: ["offense", "indignation"], def: "Angry distress from a boundary, right, norm, or dignity being crossed.", logic: "Covers the wheel term 'Violated'; offense plus moral anger." },
  { id: "betrayal", label: "Betrayal", tier: "Social/Moral", type: "emotion", v: -0.75, a: 0.6, parents: ["letdown", "violation"], def: "Pain and anger from a trusted person or group violating loyalty, safety, or confidence.", logic: "Covers the wheel term 'Betrayed'; letdown intensified by violated trust or moral boundary." },
  { id: "disrespect", label: "Disrespect", tier: "Social/Moral", type: "appraisal", v: -0.55, a: 0.55, parents: ["umbrage", "contempt"], def: "The appraisal that one's dignity, status, or boundaries have been treated as lesser.", logic: "Covers the wheel term 'Disrespected'; umbrage made explicit through perceived disregard." },
  { id: "ridicule", label: "Ridicule", tier: "Social/Moral", type: "behavior", v: -0.55, a: 0.55, parents: ["derision", "humiliation"], def: "Mocking behavior that exposes someone to laughter, contempt, or social lowering.", logic: "Covers the wheel term 'Ridiculed'; derision used as a humiliating social act." },
  { id: "mad", label: "Mad", tier: "Vector", type: "emotion", v: -0.6, a: 0.75, parents: ["anger"], def: "Everyday high-intensity anger, less explosive than rage but stronger than annoyance.", logic: "Covers the wheel term 'Mad' as common-language anger intensity." },
  { id: "aggressiveness", label: "Aggressiveness", tier: "Appraisal", type: "trait", v: -0.55, a: 0.7, parents: ["antagonism", "belligerence"], def: "A readiness to assert, attack, dominate, or confront.", logic: "Covers the wheel term 'Aggressive'; antagonistic behavior made into a persistent action tendency." },
  { id: "provocation", label: "Provocation", tier: "Appraisal", type: "appraisal", v: -0.45, a: 0.65, parents: ["annoyance", "hostility"], def: "The appraisal of being goaded, challenged, or deliberately stirred toward anger.", logic: "Covers the wheel term 'Provoked'; anger becomes mobilized when a trigger is interpreted as intentional incitement." },
  { id: "infuriation", label: "Infuriation", tier: "Appraisal", type: "emotion", v: -0.75, a: 0.9, parents: ["fury", "frustration"], def: "Intensely enraged frustration that feels difficult to contain.", logic: "Covers the wheel term 'Infuriated'; frustrated blockage escalated into fury." },
  { id: "distance", label: "Distance", tier: "Social/Moral", type: "behavior", v: -0.35, a: 0.25, parents: ["alienation", "resentment"], def: "Emotional pulling away from closeness, contact, or vulnerability.", logic: "Covers the wheel term 'Distant' as relational withdrawal rather than physical distance." },
  { id: "withdrawal", label: "Withdrawal", tier: "Social/Moral", type: "behavior", v: -0.45, a: 0.2, parents: ["distance", "apathy"], def: "Retreat from contact, effort, or emotional participation.", logic: "Covers the wheel term 'Withdrawn'; distance enacted behaviorally." },
  { id: "numbness", label: "Numbness", tier: "Somatic/Clinical", type: "mood", v: -0.5, a: 0.05, reg: "clinical", parents: ["apathy", "trauma"], def: "A muted or absent emotional response where feeling seems blocked, dulled, or unreachable.", logic: "Covers the wheel term 'Numb'; low-affect state linked to apathy and trauma without requiring a new dissociation parent." },
  { id: "disapproval", label: "Disapproval", tier: "Appraisal", type: "appraisal", v: -0.35, a: 0.35, parents: ["offense", "disdain"], def: "Negative judgment that an action, person, or choice fails a valued standard.", logic: "Covers the wheel term 'Disapproving'; social-cognitive disgust softened into judgment." },
  { id: "criticalness", label: "Criticalness", tier: "Appraisal", type: "trait", v: -0.25, a: 0.4, parents: ["scrutiny", "disapproval"], def: "A judgment-oriented stance that searches for flaws, errors, or inadequacy.", logic: "Covers the wheel term 'Critical' as an evaluative affective posture, not analytical skill alone." },
  { id: "skepticism", label: "Skepticism", tier: "Appraisal", type: "appraisal", v: -0.15, a: 0.4, parents: ["suspicion", "scrutiny"], def: "Doubtful appraisal that withholds trust until evidence is stronger.", logic: "Covers the wheel term 'Sceptical/Skeptical'; suspicion moderated by evaluative scrutiny." },
  { id: "dismissiveness", label: "Dismissiveness", tier: "Social/Moral", type: "behavior", v: -0.35, a: 0.35, parents: ["disdain", "criticalness"], def: "Rejecting or minimizing a person, feeling, or claim as unworthy of serious regard.", logic: "Covers the wheel term 'Dismissive'; disdain expressed through evaluative rejection." },
  // ---------- DISGUSTED ----------
  { id: "judgmentalness", label: "Judgmentalness", tier: "Social/Moral", type: "trait", v: -0.35, a: 0.35, parents: ["disapproval", "disdain"], def: "A tendency to evaluate others harshly or morally from a stance of superiority.", logic: "Covers the wheel term 'Judgmental'; disapproval stabilized into a recurring social stance." },
  { id: "revolt", label: "Revolt", tier: "Appraisal", type: "emotion", v: -0.7, a: 0.7, parents: ["revulsion"], def: "Strong disgusted recoil from something felt as intolerable or contaminating.", logic: "Covers the wheel term 'Revolted'; everyday synonymic child of revulsion." },
  { id: "awfulness", label: "Awfulness", tier: "Appraisal", type: "emotion", v: -0.65, a: 0.55, parents: ["horror", "disgust"], def: "A broad negative reaction that something is dreadful, wrong, or emotionally hard to bear.", logic: "Covers the wheel term 'Awful'; bridges fear-horror and disgust." },
  { id: "detestation", label: "Detestation", tier: "Social/Moral", type: "emotion", v: -0.75, a: 0.55, parents: ["loathing", "abhorrence"], def: "Strong hatred or revulsion toward something judged deeply objectionable.", logic: "Covers the wheel term 'Detestable'; object-focused loathing intensified by abhorrence." },
  { id: "repulsion", label: "Repulsion", tier: "Vector", type: "emotion", v: -0.65, a: 0.55, parents: ["disgust", "revulsion"], def: "A strong felt push away from something aversive, contaminating, or morally offensive.", logic: "Covers the wheel term 'Repelled'; withdrawal-force form of disgust." },
  { id: "hesitation", label: "Hesitation", tier: "Appraisal", type: "behavior", v: -0.2, a: 0.35, parents: ["trepidation", "caution"], def: "A pause or delay in action caused by uncertainty, reluctance, or concern.", logic: "Covers the wheel term 'Hesitant'; fear-based trepidation plus cognitive caution." },
  // ---------- SAD ----------
  { id: "hurt", label: "Hurt", tier: "Vector", type: "emotion", v: -0.65, a: 0.4, parents: ["sadness"], def: "Pain from emotional injury, especially from rejection, loss, insult, or betrayal.", logic: "Covers the wheel term 'Hurt'; sadness sharpened by injury." },
  { id: "emptiness", label: "Emptiness", tier: "Somatic/Clinical", type: "mood", v: -0.65, a: 0.1, parents: ["depression", "loneliness"], def: "A hollow lack of felt meaning, connection, or inner vitality.", logic: "Covers the wheel term 'Empty'; depressive low affect plus lonely absence." },
  { id: "powerlessness", label: "Powerlessness", tier: "Appraisal", type: "appraisal", v: -0.75, a: 0.25, parents: ["helplessness", "despair"], def: "The felt appraisal that one has no effective agency to alter events.", logic: "Covers the wheel term 'Powerless'; helplessness deepened into despairing zero-agency." },
  { id: "fragility", label: "Fragility", tier: "Appraisal", type: "appraisal", v: -0.45, a: 0.25, parents: ["vulnerability", "weakness"], def: "The felt appraisal of being easily hurt, broken, overwhelmed, or destabilized.", logic: "Covers the wheel term 'Fragile'; vulnerability interpreted through low perceived resilience." },
  { id: "victimization", label: "Victimization", tier: "Social/Moral", type: "appraisal", v: -0.7, a: 0.45, parents: ["hurt", "powerlessness"], def: "The felt appraisal of having been harmed, used, or wronged while lacking sufficient power to prevent it.", logic: "Covers the wheel term 'Victimized'; emotional injury plus powerlessness." },
  { id: "abandonment", label: "Abandonment", tier: "Social/Moral", type: "emotion", v: -0.75, a: 0.4, parents: ["loneliness", "rejection"], def: "Pain from being left, forsaken, or emotionally deserted by an attachment figure or group.", logic: "Covers the wheel term 'Abandoned'; loneliness intensified by rejection from a needed bond." },

  // ---------------- EXPANSION BATCH 2 — SAFETY / BELONGING / CALM / REGULATION ----------------
  // ---------- SAFETY / SECURITY ----------
  { id: "safety", label: "Safety", tier: "Vector", type: "emotion", v: 0.55, a: 0.15, parents: ["trust", "relief"], def: "The felt sense that threat has receded and one can lower defensive vigilance.", logic: "MULTIPLE INHERITANCE: trust permits openness; relief marks the drop in perceived danger." },
  { id: "security", label: "Security", tier: "Appraisal", type: "mood", v: 0.6, a: 0.15, parents: ["safety", "contentment"], def: "A stable sense of being protected, held, or unlikely to be harmed.", logic: "Safety stabilized over time into a low-arousal baseline." },
  { id: "emotional_safety", label: "Emotional Safety", tier: "Social/Moral", type: "appraisal", v: 0.6, a: 0.2, parents: ["safety", "acceptance"], def: "The felt permission to be honest, vulnerable, or imperfect without fear of attack or rejection.", logic: "MULTIPLE INHERITANCE: safety plus acceptance; especially useful for counseling and relational contexts." },
  { id: "sanctuary", label: "Sanctuary", tier: "Social/Moral", type: "appraisal", v: 0.65, a: 0.1, reg: "literary", parents: ["security", "relief"], def: "A place, relationship, or state experienced as protective refuge from distress or threat.", logic: "Security given a spatial or relational container; the psyche finds shelter." },
  { id: "reliance", label: "Reliance", tier: "Social/Moral", type: "behavior", v: 0.45, a: 0.25, parents: ["trust", "security"], def: "Trust expressed as willingness to depend on someone or something.", logic: "Turns felt trust into an enacted dependency." },
  { id: "faith", label: "Faith", tier: "Social/Moral", type: "appraisal", v: 0.55, a: 0.35, parents: ["trust", "hope"], def: "Trust extended across uncertainty, often when full evidence or control is unavailable.", logic: "MULTIPLE INHERITANCE: trust plus hope under uncertain future conditions." },
  // ---------- BELONGING / CONNECTION ----------
  { id: "belonging", label: "Belonging", tier: "Social/Moral", type: "emotion", v: 0.7, a: 0.3, parents: ["acceptance", "love"], def: "The felt sense of having a rightful place within a relationship, group, or community.", logic: "Acceptance becomes emotionally durable when it is embedded in attachment." },
  { id: "inclusion", label: "Inclusion", tier: "Social/Moral", type: "appraisal", v: 0.65, a: 0.3, parents: ["belonging", "acceptance"], def: "The felt experience of being brought in, counted, or invited to participate.", logic: "Belonging made socially explicit through access and participation." },
  { id: "welcome", label: "Feeling Welcomed", tier: "Social/Moral", type: "emotion", v: 0.7, a: 0.35, parents: ["acceptance", "belonging"], def: "Warm relief and pleasure from being received gladly by others.", logic: "Acceptance becomes affectively warm and immediate." },
  { id: "connectedness", label: "Connectedness", tier: "Social/Moral", type: "mood", v: 0.65, a: 0.25, parents: ["belonging", "affection"], def: "A felt sense of meaningful linkage to another person, group, place, or larger whole.", logic: "Belonging broadened beyond membership into felt emotional linkage." },
  { id: "closeness", label: "Closeness", tier: "Social/Moral", type: "emotion", v: 0.7, a: 0.3, parents: ["intimacy", "connectedness"], def: "The felt nearness of another person, emotionally or relationally.", logic: "Intimacy and connectedness converge into experienced nearness." },
  { id: "warmth", label: "Warmth", tier: "Vector", type: "emotion", v: 0.7, a: 0.3, parents: ["affection", "contentment"], def: "Gentle positive regard felt as emotional warmth, kindness, or soft friendliness.", logic: "Affection softened by contentment; useful everyday term for prosocial positive affect." },
  { id: "attachment_security", label: "Attachment Security", tier: "Somatic/Clinical", type: "appraisal", v: 0.65, a: 0.2, reg: "clinical", parents: ["security", "trust"], def: "A stable expectation that important bonds are reliable, responsive, and safe.", logic: "Clinical-relational refinement of security; trust becomes a stable attachment model." },
  { id: "receptivity", label: "Receptivity", tier: "Appraisal", type: "trait", v: 0.45, a: 0.35, parents: ["trust", "curiosity"], def: "Openness to receiving another person, feeling, idea, or experience without immediate defense.", logic: "Trust lowers threat; curiosity allows new input." },
  { id: "openness", label: "Openness", tier: "Appraisal", type: "trait", v: 0.5, a: 0.35, parents: ["receptivity", "safety"], def: "A non-defensive willingness to encounter, feel, disclose, or explore.", logic: "Receptivity stabilizes when the system feels safe enough not to close." },
  // ---------- CALM / REST / COMFORT ----------
  { id: "calm", label: "Calm", tier: "Vector", type: "mood", v: 0.55, a: 0.1, parents: ["serenity", "relief"], def: "A low-arousal state in which agitation, threat, or urgency has quieted.", logic: "Serenity plus relief; a core everyday regulation term." },
  { id: "tranquility", label: "Tranquility", tier: "Appraisal", type: "mood", v: 0.65, a: 0.05, reg: "literary", parents: ["calm", "serenity"], def: "Deep quietness of mind or environment, free from disturbance.", logic: "A more literary deepening of calm and serenity." },
  { id: "ease", label: "Ease", tier: "Vector", type: "mood", v: 0.55, a: 0.12, parents: ["calm", "contentment"], def: "A relaxed absence of strain, friction, or self-protective tension.", logic: "Calm becomes embodied as low-effort comfort." },
  { id: "restfulness", label: "Restfulness", tier: "Somatic/Clinical", type: "mood", v: 0.55, a: 0.05, parents: ["ease", "tiredness"], def: "A restorative low-arousal state in which tiredness is met by permission to recover.", logic: "Tiredness becomes positive when joined to ease and recovery rather than depletion." },
  { id: "comfort", label: "Comfort", tier: "Appraisal", type: "emotion", v: 0.55, a: 0.2, parents: ["safety", "relief"], def: "A soothing sense of being supported, eased, or protected in the presence of distress.", logic: "Safety plus relief; distress is not erased, but it becomes bearable." },
  { id: "soothing", label: "Soothing", tier: "Appraisal", type: "behavior", v: 0.45, a: 0.15, parents: ["comfort", "relief"], def: "The calming reduction of distress through gentle action, presence, sensation, or reassurance.", logic: "Comfort translated into an active calming process." },
  { id: "solace", label: "Solace", tier: "Social/Moral", type: "emotion", v: 0.25, a: 0.15, parents: ["comfort", "grief"], def: "Comfort received in sorrow, loss, or distress.", logic: "MULTIPLE INHERITANCE: grief remains present, but comfort makes it survivable." },
  { id: "consolation", label: "Consolation", tier: "Social/Moral", type: "behavior", v: 0.25, a: 0.2, parents: ["solace", "compassion"], def: "Comfort offered to someone in grief, disappointment, or distress.", logic: "Solace becomes interpersonal when compassion moves toward the sufferer." },
  // ---------- COMPOSURE / GROUNDING ----------
  { id: "composure", label: "Composure", tier: "Social/Moral", type: "trait", v: 0.45, a: 0.18, parents: ["calm", "pressure"], def: "The capacity to remain collected under demand, stress, or scrutiny.", logic: "Calm tested by pressure and retained as a controlled stance." },
  { id: "groundedness", label: "Groundedness", tier: "Appraisal", type: "mood", v: 0.5, a: 0.12, parents: ["calm", "equanimity"], def: "A stable, embodied sense of being present, oriented, and not easily swept away.", logic: "Calm given bodily anchoring; equanimity supplies evenness." },
  { id: "centeredness", label: "Centeredness", tier: "Appraisal", type: "mood", v: 0.55, a: 0.1, parents: ["groundedness", "equanimity"], def: "A felt sense of inner alignment, balance, and return to one's own center.", logic: "Groundedness deepened into organized internal balance." },
  { id: "stability", label: "Stability", tier: "Social/Moral", type: "trait", v: 0.5, a: 0.15, parents: ["security", "equanimity"], def: "A steady emotional baseline that does not shift abruptly under ordinary strain.", logic: "Security and equanimity produce continuity across changing conditions." },
  { id: "steadiness", label: "Steadiness", tier: "Social/Moral", type: "trait", v: 0.5, a: 0.18, parents: ["stability", "composure"], def: "Reliable emotional firmness, especially during challenge or uncertainty.", logic: "Stability expressed as composed continuity under pressure." },
  { id: "presence", label: "Presence", tier: "Appraisal", type: "mood", v: 0.45, a: 0.2, parents: ["groundedness", "attentiveness"], def: "A settled state of being mentally and emotionally here, rather than pulled into distraction, threat, or rumination.", logic: "Groundedness plus careful attention; the self arrives in the current moment." },
  // ---------- REGULATION / RECOVERY ----------
  { id: "regulation", label: "Regulation", tier: "Somatic/Clinical", type: "trait", v: 0.35, a: 0.25, reg: "clinical", parents: ["calm", "stress"], def: "The capacity to modulate emotional intensity, arousal, and behavior in response to internal or external demand.", logic: "Clinical-adjacent bridge: stress creates demand; calm marks successful modulation." },
  { id: "self_regulation", label: "Self-Regulation", tier: "Somatic/Clinical", type: "behavior", v: 0.4, a: 0.25, reg: "clinical", parents: ["regulation", "composure"], def: "Regulation carried out by the person through attention, behavior, interpretation, breathing, movement, or choice.", logic: "Regulation made agentic and visible as composed self-management." },
  { id: "co_regulation", label: "Co-Regulation", tier: "Somatic/Clinical", type: "behavior", v: 0.45, a: 0.2, reg: "clinical", parents: ["soothing", "trust"], def: "Regulation supported by another person's calm presence, attunement, voice, touch, or predictable care.", logic: "Soothing becomes relational when trust allows another nervous system to help stabilize one's own." },
  { id: "deescalation", label: "De-escalation", tier: "Somatic/Clinical", type: "behavior", v: 0.35, a: 0.25, parents: ["regulation", "relief"], def: "The reduction of emotional intensity, conflict, or threat activation.", logic: "Regulation measured by a movement from high arousal toward relief." },
  { id: "recovery", label: "Recovery", tier: "Somatic/Clinical", type: "appraisal", v: 0.45, a: 0.25, parents: ["relief", "resilience"], def: "The felt return of capacity, stability, or vitality after strain, distress, or depletion.", logic: "Relief becomes durable when resilience supports return to function." },
  { id: "restoration", label: "Restoration", tier: "Somatic/Clinical", type: "mood", v: 0.55, a: 0.12, parents: ["recovery", "restfulness"], def: "A replenished state in which depleted emotional or bodily resources feel renewed.", logic: "Recovery deepened by restfulness into renewed capacity." },
  { id: "resilience", label: "Resilience", tier: "Social/Moral", type: "trait", v: 0.5, a: 0.35, parents: ["hope", "stability"], def: "The capacity to recover, adapt, or continue after difficulty, threat, or loss.", logic: "Hope gives forward motion; stability gives continuity under strain." },
  { id: "fortitude", label: "Fortitude", tier: "Social/Moral", type: "trait", v: 0.45, a: 0.4, parents: ["courage", "resilience"], def: "Quiet strength in enduring pain, difficulty, fear, or adversity.", logic: "Courage becomes sustained through resilience." },
  { id: "patience", label: "Patience", tier: "Social/Moral", type: "trait", v: 0.4, a: 0.18, parents: ["calm", "hope"], def: "The capacity to remain calm while waiting, enduring delay, or allowing a process to unfold.", logic: "Calm held open by hope rather than collapsing into impatience." },
  { id: "tolerance", label: "Tolerance", tier: "Social/Moral", type: "trait", v: 0.35, a: 0.2, parents: ["patience", "equanimity"], def: "Capacity to endure discomfort, difference, or frustration without immediate rejection or escalation.", logic: "Patience plus equanimity applied to friction, ambiguity, or difference." },
  { id: "mindfulness", label: "Mindfulness", tier: "Somatic/Clinical", type: "behavior", v: 0.45, a: 0.2, reg: "clinical", parents: ["attentiveness", "equanimity"], def: "Sustained, nonreactive attention to present experience.", logic: "Attentiveness becomes regulatory when joined to equanimity." },
];

// ---------- build ----------
const seenIds = new Set();
for (const r of rows) {
  if (seenIds.has(r.id)) {
    throw new Error(`Duplicate id "${r.id}" — every id must be unique across all rows.`);
  }
  seenIds.add(r.id);
}

const nodes = {};
for (const r of rows) {
  nodes[r.id] = {
    id: r.id, label: r.label, tier: r.tier, type: r.type,
    valence: r.v, arousal: r.a,
    register: r.reg ?? E, origin: r.origin ?? "English",
    definition: r.def, placementLogic: r.logic,
    parentIds: [...r.parents], childIds: [],
  };
}
// derive childIds from parentIds (guarantees symmetry)
for (const n of Object.values(nodes)) {
  for (const p of n.parentIds) {
    if (!nodes[p]) throw new Error(`${n.id}: unknown parent ${p}`);
    nodes[p].childIds.push(n.id);
  }
}
// Depth = LONGEST path from a root (depth 1 = root). For multi-parent (DAG)
// nodes this places them below their DEEPEST parent — which matches how the
// layout engine (dagre/Sugiyama) ranks them, so the depth badge and the visual
// layer always agree. (Shortest-path made a node linked straight to a root read
// as shallow even though it renders deep.) Throws on a cycle.
const roots = Object.values(nodes).filter((n) => n.parentIds.length === 0).map((n) => n.id);
const depth = {};
const computeDepth = (id, stack = new Set()) => {
  if (depth[id] !== undefined) return depth[id];
  if (stack.has(id)) throw new Error(`Cycle detected involving "${id}" — the graph must stay acyclic.`);
  const n = nodes[id];
  if (n.parentIds.length === 0) return (depth[id] = 1);
  stack.add(id);
  const d = 1 + Math.max(...n.parentIds.map((p) => computeDepth(p, stack)));
  stack.delete(id);
  return (depth[id] = d);
};
for (const id of Object.keys(nodes)) computeDepth(id);
for (const n of Object.values(nodes)) n.depth = depth[n.id];

const out = {
  metadata: {
    version: "0.2.0",
    note: "Generated by scripts/build-data.mjs. Edit that file, not this one. depth is computed (graph distance); register/type/origin are independent facets.",
    totalNodes: Object.keys(nodes).length,
    rootNodes: roots,
    facets: {
      valence: "-1..1 (Russell circumplex)", arousal: "0..1",
      register: ["everyday", "literary", "clinical", "loanword", "archaic"],
      type: ["emotion", "mood", "trait", "appraisal", "behavior", "disorder"],
      membershipRule: "Affective Dependency Test: included only if primary meaning is inextricably rooted in a specific affective state.",
    },
  },
  nodes,
};

mkdirSync(`${here}/../src/data`, { recursive: true });
writeFileSync(`${here}/../src/data/emotions.json`, JSON.stringify(out, null, 2) + "\n");

// summary + multi-parent report
const multi = Object.values(nodes).filter((n) => n.parentIds.length > 1).map((n) => n.label);
const byType = {};
for (const n of Object.values(nodes)) byType[n.type] = (byType[n.type] || 0) + 1;
console.log(`wrote ${Object.keys(nodes).length} nodes`);
console.log("by type:", byType);
console.log("multi-parent (DAG):", multi.join(", ") || "none");