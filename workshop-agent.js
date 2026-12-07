/* Work mode (작업 모드) of the AI chat in the Workshop: tapping Haneul on a maker page opens the chat, the member says what
   they want, and the AI acts on the open maker the way a coding agent does: it plans briefly, then performs edits step by
   step, reads what each step did (the writer's checks, the simulation's output and errors) and goes on until it is done.
   This file is the registry the makers sign into and the one list of what the AI may do in each:
     problem  the problem writer (teach.js, #/workshop/make; teach-write.js draws it), and the problem makers behind it:
              similar problems (/api/learn/variants) and new ones from a description (/api/workshop/ai/problem)
     paper    the test-paper builder (teach.js, #/workshop/make)
     sim      the simulation maker (workshop-compute.js, #/workshop/create): code, language, run
     figure   the figure editor (draw.js, #/workshop/draw): the scene's objects (draw-scene.mjs)
   A maker registers itself when it is mounted: HL_WORKSHOP_AGENT.register(kind, {describe(), apply(action),
   snapshot?(), restore?(snapshot), active?()}); apply returns what the action did, or {error} when it could not do it. The chat (ai-chat.js) finds the current one — in its own page or in a
   same-origin Workshop frame — with HL_WORKSHOP_AGENT.current(), and every action the model returns is checked here
   against ACTIONS before the maker sees it: an unknown action, an unknown field, a wrong type or a value out of range is
   refused and reported back to the model. Nothing here runs code: a simulation's code only ever runs in the simulation
   maker's own sandboxed runtime. The server (community/src/ai-agent.js) imports the same ACTIONS, so the model is told
   exactly what this file accepts. window.HL_WORKSHOP_AGENT in the browser, module.exports in Node and the Worker. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HL_WORKSHOP_AGENT=api;})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  /* ── the schemas: a small JSON Schema subset (object, string, number, integer, boolean, array, enum) ── */
  const str=(maxLength,description)=>({type:'string',maxLength,...(description?{description}:{})});
  const num=(minimum,maximum,description)=>({type:'number',minimum,maximum,...(description?{description}:{})});
  const int=(minimum,maximum,description)=>({type:'integer',minimum,maximum,...(description?{description}:{})});
  const bool=description=>({type:'boolean',...(description?{description}:{})});
  const oneOf=(list,description)=>({type:'string',enum:list,...(description?{description}:{})});
  const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
  const free=description=>({type:'object',description});   /* checked by the maker itself (a figure object: validateScene) */
  const arr=(items,maxItems,description)=>({type:'array',items,maxItems,...(description?{description}:{})});

  const LEVELS=['easy','medium','hard','olympiad'];
  const PAPER_SOURCES=['kr','ap1','ap2','apcm','jeem','fma','usapho'];
  /* the writer's fields (teach-write.js TOPICS) and the variant maker's modes (community/src/learn-services.js) */
  const TOPICS=['mechanics','em','thermal','optics','fluids','quantum','relativity','solid','nuclear','particle','astro','experiment','math','other'];
  const VARY_MODES=['numbers','context','new'];
  const SCENE_OBJECT=free('one figure object: {id, type, …fields} of the figure editor (see the scene fields)');
  const SCENE_OBJECTS=arr(SCENE_OBJECT,60,'figure objects');
  const ACTIONS={
    problem:{
      set_text:{description:'Set the problem statement q ($...$ for maths), the worked solution sol, the level, the field (topic) or the unit of the curriculum (unit). Give only the fields to change.',
        params:obj({q:str(4000),sol:str(4000),level:oneOf(LEVELS),topic:oneOf(TOPICS),unit:str(40,'unit of the curriculum, e.g. "kinematics"')})},
      set_part:{description:'Set part number `part` (0 is (a), 1 is (b) …); part equal to the current number of parts adds a new part. kind: num (a number with a unit), expr (a formula) or mc (multiple choice with choices and the index correct). answer is a number or a calculator formula (9.8, 2*sqrt(g*L)), never LaTeX; unit like m/s; tol is the tolerance in %; pts the points.',
        params:obj({part:int(0,7),q:str(1000,'the question of this part'),kind:oneOf(['num','expr','mc']),answer:str(400),unit:str(24),tol:num(0,20),pts:num(0,100),
          choices:arr(str(300),8,'the choices of a multiple-choice part, without their marks'),correct:int(0,7,'index of the right choice')},['part'])},
      remove_part:{description:'Remove part number `part` (a problem keeps at least one part).',params:obj({part:int(0,7)},['part'])},
      set_source:{description:'Where the problem comes from: own (written by the member), cited (based on a source, name it in text), permitted (used with permission, say whose).',
        params:obj({kind:oneOf(['own','cited','permitted']),text:str(200)},['kind'])},
      set_figure:{description:'Draw the problem\'s figure with the figure editor\'s objects (it replaces the figure). Keep it simple: the bodies, surfaces, links and labelled forces the problem needs.',
        params:obj({title:str(80),objects:SCENE_OBJECTS},['objects'])},
      remove_figure:{description:'Remove the figure.',params:obj({})},
      check:{description:'Read the writer\'s checks again (missing or unreadable answers, missing source).',params:obj({})},
      make_similar:{description:'Make problems like the one in the writer with HaslaLab\'s variant maker (it writes them and solves each a second time to check): numbers changes only the numbers, context the situation, new the question type. The first opens in the writer, the others go into the member\'s list of drafts. Takes about a minute and counts against the member\'s daily variant runs.',
        params:obj({count:int(1,5),mode:oneOf(VARY_MODES),level:oneOf(['easier','same','harder']),format:oneOf(['free','mc'])})},
      generate_problem:{description:'Write new problems from a description with HaslaLab\'s problem maker (it writes the statement, answer and solution, recomputes each answer, and can draw a figure). The first opens in the writer, the others go into the member\'s list of drafts. Takes about 30 seconds and counts against the member\'s daily AI runs.',
        params:obj({prompt:str(1500,'what the problem is about, with any values or conditions the member gave'),unit:str(60),level:oneOf(LEVELS),count:int(1,5),format:oneOf(['mc','short','written']),with_figure:bool()},['prompt'])},
      add_to_paper:{description:'Put the finished problem into the test paper (only when the member asked for it).',params:obj({})},
      open_paper:{description:'Switch the maker to the test-paper builder.',params:obj({})},
    },
    paper:{
      set_info:{description:'Set the paper\'s header fields. Give only the fields to change.',
        params:obj({title:str(120),school:str(120),info:str(120,'class and date'),minutes:str(8),note:str(600,'instructions')})},
      set_options:{description:'Layout options: two columns, answer key, solutions, working space, exam blueprint.',
        params:obj({two:bool(),key:bool(),sol:bool(),space:bool(),bp:bool()})},
      search:{description:'Search HaslaLab\'s problems to add. source: kr (Korean practice exams, multiple choice), ap1, ap2, apcm (AP Physics), jeem (JEE Main), fma, usapho. Returns keys to use with add_problems.',
        params:obj({source:oneOf(PAPER_SOURCES),query:str(80,'words to look for in the problem text'),unit:str(40),limit:int(1,10)},['source'])},
      add_problems:{description:'Add problems found by search, by key.',params:obj({keys:arr(str(80),12),pts:num(0,100)},['keys'])},
      add_own:{description:'Add a problem written here (q with $...$ maths, answer, unit, solution).',
        params:obj({q:str(4000),answer:str(400),unit:str(24),sol:str(4000),pts:num(0,100)},['q'])},
      remove:{description:'Remove the item at index.',params:obj({index:int(0,199)},['index'])},
      move:{description:'Move the item at index from to index to.',params:obj({from:int(0,199),to:int(0,199)},['from','to'])},
      set_points:{description:'Set the points of the item at index.',params:obj({index:int(0,199),pts:num(0,100)},['index','pts'])},
      open_writer:{description:'Switch the maker to the problem writer, to write one problem with parts, answers and a figure.',params:obj({})},
    },
    sim:{
      set_code:{description:'Replace the whole program (Python 3 with the standard library or numpy, plot(x, y, label) draws a graph; or ISO C17 printing one x,y pair per line). Always the complete program.',
        params:obj({code:str(60000),language:oneOf(['python','c'])},['code'])},
      set_language:{description:'Switch the program\'s language (each language keeps its own code).',params:obj({language:oneOf(['python','c'])},['language'])},
      set_title:{description:'Set the project title and/or description.',params:obj({title:str(80),description:str(3000)})},
      run:{description:'Run the program in the maker\'s sandbox and read its output, plots and errors (like running the tests). Run after every code change; fix the code if it fails.',params:obj({})},
    },
    figure:{
      set_scene:{description:'Replace the whole figure: its objects, and optionally its title, g and drawing style.',
        params:obj({objects:SCENE_OBJECTS,title:str(80),g:num(0.1,30),style:oneOf(['textbook','classic','modern','olympiad','jee','suneung','print'])},['objects'])},
      add_objects:{description:'Add objects to the figure (new unique ids).',params:obj({objects:SCENE_OBJECTS},['objects'])},
      update_object:{description:'Change fields of the object with this id (its type stays).',params:obj({id:str(24),fields:free('the fields to change, e.g. {"mass": 2, "label": "m_1"}')},['id','fields'])},
      remove_objects:{description:'Remove objects by id (what is tied to them goes too).',params:obj({ids:arr(str(24),60)},['ids'])},
      set_info:{description:'Set the figure title, g or drawing style.',params:obj({title:str(80),g:num(0.1,30),style:oneOf(['textbook','classic','modern','olympiad','jee','suneung','print'])})},
    },
  };
  const KINDS=Object.keys(ACTIONS);
  const MAX_ACTIONS=8,RESULT_CHARS=4000,STATE_CHARS=24000;

  /* ── the check ── */
  const kindOf=v=>Array.isArray(v)?'array':v===null?'null':typeof v;
  function check(schema,value,path='',out=[]){
    if(out.length>=8)return out;
    const at=path||'value';
    if(schema.enum){if(typeof value!=='string'||!schema.enum.includes(value))out.push(`${at} must be one of ${schema.enum.join(', ')}`);return out;}
    switch(schema.type){
      case 'string':
        if(typeof value!=='string')out.push(`${at} must be a string`);
        else if(schema.maxLength!=null&&value.length>schema.maxLength)out.push(`${at} is longer than ${schema.maxLength} characters`);
        break;
      case 'number':case 'integer':
        if(typeof value!=='number'||!Number.isFinite(value))out.push(`${at} must be a number`);
        else if(schema.type==='integer'&&!Number.isInteger(value))out.push(`${at} must be a whole number`);
        else if((schema.minimum!=null&&value<schema.minimum)||(schema.maximum!=null&&value>schema.maximum))out.push(`${at} must be between ${schema.minimum} and ${schema.maximum}`);
        break;
      case 'boolean':if(typeof value!=='boolean')out.push(`${at} must be true or false`);break;
      case 'array':
        if(!Array.isArray(value)){out.push(`${at} must be a list`);break;}
        if(schema.maxItems!=null&&value.length>schema.maxItems){out.push(`${at} has more than ${schema.maxItems} items`);break;}
        value.forEach((v,i)=>check(schema.items,v,`${at}[${i}]`,out));
        break;
      case 'object':
        if(kindOf(value)!=='object'){out.push(`${at} must be an object`);break;}
        if(!schema.properties)break;   /* free: the maker checks it */
        for(const k of schema.required||[])if(value[k]===undefined)out.push(`${path?path+'.':''}${k} is required`);
        for(const [k,v] of Object.entries(value)){
          if(!Object.hasOwn(schema.properties,k)){if(schema.additionalProperties===false)out.push(`${path?path+'.':''}${k} is not a field of this action`);continue;}
          if(v!==undefined)check(schema.properties[k],v,path?path+'.'+k:k,out);
        }
        break;
    }
    return out;
  }
  /* one action of the model ({type, …params}) against a kind's list: [] when it may be applied */
  function validate(kind,action){
    const list=ACTIONS[kind];
    if(!list)return ['unknown maker '+kind];
    if(kindOf(action)!=='object'||typeof action.type!=='string')return ['an action is an object with a "type"'];
    const spec=Object.hasOwn(list,action.type)?list[action.type]:null;
    if(!spec)return [`unknown action "${action.type}" (allowed: ${Object.keys(list).join(', ')})`];
    const {type,...params}=action;
    return check(spec.params,params);
  }
  /* the list as the model reads it: [{type, description, params}] */
  const catalogue=kind=>Object.entries(ACTIONS[kind]||{}).map(([type,s])=>({type,description:s.description,params:s.params}));
  /* a value cut to a size (a long result or state must not flood the model) */
  function clip(value,n){
    let s;try{s=JSON.stringify(value===undefined?null:value);}catch(e){return null;}
    if(s.length<=n)return JSON.parse(s);
    return {truncated:true,json:s.slice(0,n)};
  }
  const plain=v=>{try{return JSON.parse(JSON.stringify(v===undefined?null:v));}catch(e){return null;}};

  /* ── the registry ── */
  const entries=[];
  function register(kind,adapter){
    if(!Object.hasOwn(ACTIONS,kind))throw new Error('unknown kind '+kind);
    if(!adapter||typeof adapter.describe!=='function'||typeof adapter.apply!=='function')throw new Error('an adapter needs describe() and apply()');
    const e={kind,adapter};entries.push(e);
    return ()=>{const i=entries.indexOf(e);if(i>=0)entries.splice(i,1);};
  }
  const live=e=>{try{return typeof e.adapter.active!=='function'||!!e.adapter.active();}catch(x){return false;}};
  /* the maker the member is working in: the latest registered one that is active */
  function current(){
    for(let i=entries.length-1;i>=0;i--){const e=entries[i];if(live(e))return handle(e);}
    return null;
  }
  function handle(e){
    const a=e.adapter;
    return {kind:e.kind,actions:catalogue(e.kind),
      describe(){try{return clip(a.describe(),STATE_CHARS);}catch(x){return {error:String(x&&x.message||x).slice(0,200)};}},
      snapshot(){return plain(typeof a.snapshot==='function'?a.snapshot():a.describe());},
      async restore(s){if(typeof a.restore==='function')return a.restore(plain(s));throw new Error('this maker cannot undo');},
      validate:action=>validate(e.kind,action),
      async run(action){
        const type=kindOf(action)==='object'&&typeof action.type==='string'?action.type.slice(0,40):'?';
        const errors=validate(e.kind,action);
        if(errors.length)return {type,ok:false,error:'refused: '+errors.join('; ')};
        try{
          const r=await a.apply(plain(action));
          if(r&&typeof r==='object'&&r.error)return {type,ok:false,error:String(r.error).slice(0,600)};
          return {type,ok:true,result:clip(r===undefined?null:r,RESULT_CHARS)};
        }catch(x){return {type,ok:false,error:String(x&&x.message||x).slice(0,600)};}
      }};
  }
  return {ACTIONS,KINDS,LEVELS,MAX_ACTIONS,STATE_CHARS,RESULT_CHARS,check,validate,catalogue,clip,register,current};
});
