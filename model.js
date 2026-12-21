export const CATEGORIES = [
  'TP','NP','VP','PP','AdjP','AdvP','DP','CP','XP','PerfP','ProgP','VoiceP','NegP','EMPTY',
  'T′','N′','V′','P′','Adj′','Adv′','D′','C′','X′','Perf′','Prog′','Voice′','Neg′',
  'T','N','V','P','Adj','Adv','D','C','Conj','X','Perf','Prog','Voice','Neg'
];
export const PHRASES = new Set(CATEGORIES.slice(0,14));
export const LABEL_GROUPS = {
  PHRASES: CATEGORIES.slice(0,14),
  'X-BAR PROJECTIONS': CATEGORIES.slice(14,27),
  HEADS: CATEGORIES.slice(27)
};
const BUILTIN_PROJECTIONS = new Set(LABEL_GROUPS['X-BAR PROJECTIONS']);
const BUILTIN_HEADS = new Set(LABEL_GROUPS.HEADS);
const CUSTOM_BASE = /^[\p{L}][\p{L}\p{M}\p{N}_-]{0,23}$/u;

// Custom labels are stored on nodes, never added to the predefined inventory.
export function normalizeCustomLabel(value) {
  return String(value ?? '').trim().replace(/['’]$/u, '′');
}
export function categoryType(label) {
  if (PHRASES.has(label)) return 'phrase';
  if (BUILTIN_PROJECTIONS.has(label)) return 'projection';
  if (BUILTIN_HEADS.has(label)) return 'head';
  if (typeof label !== 'string') return null;
  const type = label.endsWith('′') ? 'projection' : label.endsWith('P') ? 'phrase' : 'head';
  const base = type === 'head' ? label : label.slice(0,-1);
  return base !== 'EMPTY' && CUSTOM_BASE.test(base) ? type : null;
}
export const isProjection = label => categoryType(label) === 'projection';
export const isPhrase = label => categoryType(label) === 'phrase';
export const isHead = label => categoryType(label) === 'head';
export const uid = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID().replace(/-/g,'').slice(0,12);
  return Math.random().toString(16).slice(2,14).padEnd(12,'0');
};
export function makeNode(label='?') {
  return {
    label,
    uid:uid(),
    word_index:null,
    null_element:false,
    trace:null,
    movement_arrows:[],
    pied_piping_circle:false,
    movement_chain_id:'',
    movement_index:'',
    label_features:'',
    lexical_features:'',
    form_feature:'',
    coindexation:'',
    triangle_text:null,
    triangle_indices:[],
    comments:[],
    children:[]
  };
}
export function normalizeNode(raw) {
  if (!raw || typeof raw !== 'object') throw Error('Invalid syntax tree.');
  return {
    label: String(raw.label ?? '?'),
    uid: String(raw.uid || uid()),
    word_index: raw.word_index ?? null,
    null_element: raw.null_element === true,
    trace: raw.trace == null ? null : {
      placement: String(raw.trace.placement ?? ''),
      kind: String(raw.trace.kind ?? ''),
      subscript: String(raw.trace.subscript ?? '')
    },
    movement_arrows: Array.isArray(raw.movement_arrows)
      ? raw.movement_arrows.map(value => String(value)) : [],
    pied_piping_circle: raw.pied_piping_circle === true &&
      isPhrase(String(raw.label ?? '?')) && raw.label !== 'EMPTY' && raw.trace == null,
    movement_chain_id: String(raw.movement_chain_id ?? ''),
    movement_index: String(raw.movement_index ?? ''),
    label_features: String(raw.label_features ?? ''),
    lexical_features: String(raw.lexical_features ?? ''),
    form_feature: String(raw.form_feature ?? ''),
    coindexation: String(raw.coindexation ?? ''),
    triangle_text: raw.triangle_text ?? null,
    triangle_indices: [...(raw.triangle_indices ?? [])],
    comments: (raw.comments ?? []).map(c => ({...c})),
    children: (raw.children ?? []).map(normalizeNode)
  };
}
export const clone = value => JSON.parse(JSON.stringify(value));
export function* walk(node) {
  yield node;
  for (const c of node.children) yield* walk(c);
}
export const findNode = (root, id) => [...walk(root)].find(n => n.uid === id) ?? null;
export const findParent = (root,id) => [...walk(root)].find(n=>n.children.some(c=>c.uid===id)) ?? null;
export function usedWordIndices(root) {
  const result=[];
  for (const n of walk(root)) {
    if (n.word_index!==null) result.push(n.word_index);
    result.push(...n.triangle_indices);
  }
  return result;
}
export function tokenize(sentence, joinHyphens = true) {
  const text = String(sentence);
  if (!joinHyphens) {
    return text.match(/[\p{L}\p{N}_]+(?:['’][\p{L}\p{N}_]+)*/gu) ?? [];
  }
  return text
    .replace(/(\p{N})[-\u2010\u2011](?=\p{N})/gu, '$1 ')
    .match(/[\p{L}\p{N}_]+(?:['’\u2010\u2011-][\p{L}\p{N}_]+)*/gu) ?? [];
}
export function worksheetItems(sentence,joinHyphens=true,splitClitics=true){
  const source=String(sentence),tokens=tokenize(source,joinHyphens);
  if(!splitClitics||!/(?:['’]|cannot)/i.test(source))return tokens.map(text=>({text}));

  const items=[];
  let cursor=0,quote='';
  for(const word of tokens){
    const start=source.indexOf(word,cursor);
    for(const ch of source.slice(cursor,start)){
      if(ch===quote)quote='';
      else if(ch==='‘')quote='’';
      else if(ch==="'")quote="'";
    }
    cursor=start+word.length;

    const [base,...endings]=word.split(/(?=(?:n['’]t|['’](?:ll|re|ve|[sdm]))+$)/i);
    const mark=source[cursor];
    if(/s$/i.test(word)&&(mark==="'"||mark==='’')&&mark!==quote){
      endings.push(mark);
      cursor++;
    }
    const first={text:base};
    if(/^cannot$/i.test(base)){
      first.text=base.slice(0,3);
      endings.unshift(base.slice(3));
    }
    // A triangle covering both parts keeps the original spelling.
    if(/^(ca|wo|sha)$/i.test(base)&&/^n['’]t$/i.test(endings[0])){
      const full={ca:'can',wo:'will',sha:'shall'}[base.toLowerCase()];
      first.pair=base+endings[0];
      first.text=base===base.toUpperCase()?full.toUpperCase():base[0]+full.slice(1);
      endings[0]=endings[0]===endings[0].toUpperCase()?'NOT':'not';
    }
    items.push(first);
    for(const text of endings)items.push({text,joinLeft:true});
  }
  return items;
}

export function worksheetPhrase(items,indices){
  let result='';
  for(let i=0;i<indices.length;i++){
    const item=items[indices[i]];
    if(i&&!item.joinLeft)result+=' ';
    if(item.pair&&indices[i+1]===indices[i]+1){
      result+=item.pair;
      i++;
    }else result+=item.text;
  }
  return result;
}

export function isAllowedLabel(root,node,label) {
  const type = categoryType(label);
  if (!type) return false;
  if (node===root && (type!=='phrase' || label==='EMPTY')) return false;
  if (label==='EMPTY' && (node.children.length || node.word_index!==null ||
      node.triangle_text!==null || node.null_element || node.trace)) return false;
  if (node.children.length && type==='head') return false;
  if (node.triangle_text!==null && (type!=='phrase' || label==='EMPTY')) return false;
  if ((node.word_index!==null || node.null_element) && type!=='head') return false;
  if (node.trace && (label==='EMPTY' ||
      type!==(isHead(node.label) ? 'head' : 'phrase'))) return false;
  return true;
}
export function allowedLabels(root,node) {
  return CATEGORIES.filter(label=>isAllowedLabel(root,node,label));
}
export function ensureTreeShape(root,words) {
  const nodes=[...walk(root)];
  if (nodes.length>150 || new Set(nodes.map(n=>n.uid)).size!==nodes.length)
    throw Error('Tree is too large or contains repeated node IDs.');
  const knownIds=new Set(nodes.map(n=>n.uid));
  for(const n of nodes){
    if(n.trace!==null){
      const t=n.trace;
      if(typeof t!=='object' ||
         !['replace-label','below-head'].includes(t.placement) ||
         !['index','category','lexical'].includes(t.kind) ||
         typeof t.subscript!=='string' || t.subscript.length>40)
        throw Error('Invalid movement trace notation.');
      if(!isHead(n.label) && !(isPhrase(n.label) && n.label!=='EMPTY'))
        throw Error('A trace requires a head or phrase category.');
      if(t.placement==='below-head'&&!isHead(n.label))
        throw Error('Only a head can have a trace below its label.');
      if(n===root || n.children.length || n.word_index!==null ||
         n.null_element || n.triangle_text!==null)
        throw Error('A trace must occupy an empty non-root terminal position.');
    }
    if(!Array.isArray(n.movement_arrows) || n.movement_arrows.length>30 ||
       n.movement_arrows.some(id=>typeof id!=='string'||!knownIds.has(id)||id===n.uid))
      throw Error('Invalid movement arrow in saved tree.');
    if(n.movement_chain_id.length>32 || n.movement_index.length>20)
      throw Error('Invalid movement-chain identifier.');
    if(n.movement_chain_id && !n.movement_index)
      throw Error('A movement chain must have a visible index.');
    if(n.children.length>3) throw Error('Nodes with more than three daughters are not supported.');
    if(n.word_index!==null && (!Number.isInteger(n.word_index)||n.word_index<0||n.word_index>=words.length))
      throw Error('Invalid terminal word index in saved tree.');
    if(n.null_element && (n.word_index!==null || n.children.length || !isHead(n.label) || n.triangle_text!==null))
      throw Error('A null lexical item requires a terminal head.');    
    if(n.triangle_text!==null){
      if(typeof n.triangle_text!=='string'||!n.triangle_text.trim()||n.triangle_text.length>300)
        throw Error('Invalid triangle text in saved tree.');
      if(!isPhrase(n.label)||n.label==='EMPTY'||n.children.length||n.word_index!==null||n.trace)
        throw Error('A triangle requires a terminal phrase node.');
      const a=n.triangle_indices;
      if(!a.length || a.some(i=>!Number.isInteger(i)||i<0||i>=words.length) ||
         a.some((i,j)=>j>0&&i!==a[j-1]+1))
        throw Error('Triangle words must be a contiguous worksheet span.');
    } else if (n.triangle_indices.length) throw Error('Triangle word indices without a triangle.');
  }
}
export function validateBank(data) {
  const sentences=data.sentences;
  if(!Array.isArray(sentences)||sentences.length<1||sentences.length>1000)
    throw Error('Work must contain 1–1000 exercise entries.');
  if(sentences.some(s=>typeof s!=='string'||!tokenize(s).length||s.length>600))
    throw Error('Every exercise needs text (up to 600 characters).');
  const original_count=data.original_count ?? sentences.length;
  const labels=data.exercise_ids ?? sentences.map((_,i)=>String(i+1));
  if(!Number.isInteger(original_count)||original_count<1||original_count>Math.min(200,sentences.length)||
     !Array.isArray(labels)||labels.length!==sentences.length||
     labels.some(x=>typeof x!=='string')||new Set(labels).size!==labels.length||
     Array.from({length:original_count},(_,i)=>String(i+1)).some(x=>!labels.includes(x))||
     labels.some(x=>!/^\d+[a-z]*$/.test(x)||+x.replace(/[a-z]+$/,'')<1||+x.replace(/[a-z]+$/,'')>original_count))
    throw Error('Invalid exercise labels or original exercise count.');
  return {name:String(data.name ?? 'Imported worksheet').slice(0,90),sentences:[...sentences],exercise_ids:[...labels],original_count};
}
export function readProgress(work){
  if(work?.format!=='syntax-tree-builder-work-1') throw Error('Not a Syntax Tree Builder saved-work file.');
  const bank=validateBank({name:work.bank_name??'Recovered work',...work});
  const joinHyphens=work.join_hyphens===true;
  const splitClitics=work.split_clitics===true;
  const trees={};
  if(!work.trees||typeof work.trees!=='object') throw Error('Saved work is missing its trees.');
  for(const [key,raw] of Object.entries(work.trees)){
    const index=Number(key);
    if(!Number.isInteger(index)||index<0||index>=bank.sentences.length) throw Error('Invalid sentence number in saved file.');
    const tree=normalizeNode(raw);
    ensureTreeShape(tree,worksheetItems(bank.sentences[index],joinHyphens,splitClitics));
    trees[index]=tree;
  }
  const current_index=Number.isInteger(work.current_index)&&work.current_index>=0&&work.current_index<bank.sentences.length?work.current_index:0;
  return {...bank,trees,current_index,joinHyphens,splitClitics};
}
export function duplicateSuffix(number){
  let result='';
  while(number){number--;result=String.fromCharCode(97+number%26)+result;number=Math.floor(number/26);}
  return result;
}
