import {
  Accessibility,
  Activity,
  Ambulance,
  Ban,
  Bath,
  BedDouble,
  Bus,
  Camera,
  Car,
  Check,
  Clock,
  Coffee,
  Compass,
  Droplets,
  Flame,
  Hand,
  HandHeart,
  HeartHandshake,
  HelpCircle,
  Home,
  Hospital,
  Keyboard,
  Languages,
  Leaf,
  MapPin,
  MessageSquare,
  MessageSquareOff,
  MessagesSquare,
  Mic,
  Navigation,
  PhoneCall,
  Pill,
  Plane,
  Receipt,
  RotateCcw,
  ShieldAlert,
  Siren,
  Smile,
  Stethoscope,
  Store,
  Ticket,
  TrainFront,
  User,
  Users,
  Utensils,
  Volume2,
} from 'lucide-react';

export const SYMBOL_ICON_MAP = {
  accessibility: Accessibility,
  ambulance: Ambulance,
  auto: Car,
  bathroom: Bath,
  bill: Receipt,
  bus: Bus,
  call: PhoneCall,
  camera: Camera,
  communicate: MessageSquare,
  compass: Compass,
  directions: Navigation,
  doctor: Stethoscope,
  emergency: Siren,
  family: Users,
  food: Utensils,
  hello: Smile,
  help: ShieldAlert,
  home: Home,
  hospital: Hospital,
  hotel: BedDouble,
  keyboard: Keyboard,
  lost: MapPin,
  medicine: Pill,
  mic: Mic,
  no: Ban,
  'no-speech': MessageSquareOff,
  'no-spicy': Flame,
  'non-veg': Utensils,
  pain: Activity,
  person: User,
  phrases: MessagesSquare,
  plane: Plane,
  please: HandHeart,
  question: HelpCircle,
  repeat: RotateCcw,
  rest: Coffee,
  restaurant: Store,
  sign: Hand,
  speak: Volume2,
  station: TrainFront,
  taxi: Car,
  thanks: HeartHandshake,
  ticket: Ticket,
  train: TrainFront,
  translate: Languages,
  veg: Leaf,
  wait: Clock,
  water: Droplets,
  yes: Check,
};

export function getSymbolIcon(iconKey) {
  return SYMBOL_ICON_MAP[iconKey] || MessageSquare;
}

export const BUILDER_SYMBOL_GROUPS = [
  {
    id: 'starters',
    label: 'Start',
    symbols: [
      { id: 'sym-i', word: 'I', label: 'I', iconKey: 'person' },
      { id: 'sym-we', word: 'We', label: 'We', iconKey: 'family' },
      { id: 'sym-please', word: 'Please', label: 'Please', iconKey: 'please' },
      { id: 'sym-where', word: 'Where is', label: 'Where is', iconKey: 'directions' },
    ],
  },
  {
    id: 'actions',
    label: 'Action',
    symbols: [
      { id: 'sym-need', word: 'need', label: 'Need', iconKey: 'communicate' },
      { id: 'sym-want', word: 'want', label: 'Want', iconKey: 'please' },
      { id: 'sym-have', word: 'have', label: 'Have', iconKey: 'pain' },
      { id: 'sym-call', word: 'call', label: 'Call', iconKey: 'call' },
      { id: 'sym-goto', word: 'go to', label: 'Go to', iconKey: 'compass' },
    ],
  },
  {
    id: 'items',
    label: 'Needs, Health & Travel',
    symbols: [
      { id: 'sym-water', word: 'water', label: 'Water', iconKey: 'water' },
      { id: 'sym-food', word: 'food', label: 'Food', iconKey: 'food' },
      { id: 'sym-toilet', word: 'toilet', label: 'Toilet', iconKey: 'bathroom' },
      { id: 'sym-rest', word: 'rest', label: 'Rest', iconKey: 'rest' },
      { id: 'sym-pain', word: 'pain', label: 'Pain', iconKey: 'pain' },
      { id: 'sym-medicine', word: 'medicine', label: 'Medicine', iconKey: 'medicine' },
      { id: 'sym-doctor', word: 'a doctor', label: 'Doctor', iconKey: 'doctor' },
      { id: 'sym-hospital', word: 'the hospital', label: 'Hospital', iconKey: 'hospital' },
      { id: 'sym-help', word: 'help', label: 'Help', iconKey: 'help' },
      { id: 'sym-train', word: 'the train', label: 'Train', iconKey: 'train' },
      { id: 'sym-bus', word: 'the bus', label: 'Bus', iconKey: 'bus' },
      { id: 'sym-auto', word: 'an auto-rickshaw', label: 'Auto', iconKey: 'auto' },
      { id: 'sym-hotel', word: 'my hotel', label: 'Hotel', iconKey: 'hotel' },
      { id: 'sym-family', word: 'my family', label: 'Family', iconKey: 'family' },
      { id: 'sym-home', word: 'home', label: 'Home', iconKey: 'home' },
    ],
  },
];

const NOUN_ARTICLES = {
  toilet: 'the toilet',
  doctor: 'a doctor',
  hospital: 'the hospital',
};

export function buildSentenceFromSymbols(selectedSymbols) {
  if (!Array.isArray(selectedSymbols) || selectedSymbols.length === 0) {
    return '';
  }

  const words = selectedSymbols.map((item) => item.word);

  // Handle common natural phrasing patterns cleanly
  if (words[0] === 'Where is' && words.length >= 2) {
    const rest = words
      .slice(1)
      .map((w) => NOUN_ARTICLES[w] || w)
      .join(' ');
    return `Where is ${rest}?`;
  }

  if (words[0] === 'I' && words[1] === 'want' && words[2] === 'go to' && words.length >= 4) {
    const rest = words.slice(3).join(' ');
    return `I want to go to ${rest}.`;
  }

  if (words[0] === 'I' && words[1] === 'need' && words[2] === 'go to' && words.length >= 4) {
    const rest = words.slice(3).join(' ');
    return `I need to go to ${rest}.`;
  }

  if (words[0] === 'I' && words[1] === 'need' && words[2] === 'toilet') {
    return 'I need the toilet.';
  }

  if (words[0] === 'I' && words[1] === 'need' && words[2] === 'rest') {
    return 'I need to rest.';
  }

  const raw = words.join(' ').replace(/\s+/g, ' ').trim();
  if (!raw) {
    return '';
  }

  const capitalized = raw.charAt(0).toUpperCase() + raw.slice(1);
  if (/[?.!]$/.test(capitalized)) {
    return capitalized;
  }
  return `${capitalized}.`;
}
