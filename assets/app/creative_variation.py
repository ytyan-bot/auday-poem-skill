"""Independent sampling; subject selection remains grounded in the day's sources."""
import secrets
TOPICS={'哲言':['日常照料','关系与边界','选择与代价','时间与节奏','工作与自我','发现与好奇'], '歌词':['日常片段','陪伴与牵挂','离开与归来','未说出口的话','小小愿望','自我独白'], '古诗':['咏物','日常','行旅','怀人','抒怀','诙谐']}
TONES={'哲言':['温柔克制','清醒简洁','轻巧有趣'],'歌词':['轻柔口语','明亮轻快','安静含蓄'],'古诗':['清淡疏朗','温婉含蓄','轻灵活泼']}
def plan(data,previous=None):
    genre='古诗' if data['type']=='诗词' else data['type']
    settings=data.get('randomness',{})
    if not isinstance(settings,dict):raise ValueError('随机选项格式错误')
    flags={k:settings.get(k,True) is True for k in ('topic','form','tone')}
    old=previous or {}; prior=old.get('creativePlan',{})
    topics=list(TOPICS[genre]);secrets.SystemRandom().shuffle(topics)
    result={'randomness':flags,'topicCandidates':topics,'topicPolicy':'根据当天原始回顾选有依据的题材；优先探索不同于上一版的合适题材，不为随机编造经历。' if flags['topic'] else '优先保持上一版题材；没有上一版时按当天素材选。','previousChoice':old.get('creativeChoice',{}),'tone':secrets.choice(TONES[genre]) if flags['tone'] else prior.get('tone','自然克制')}
    if genre=='古诗':
        result['form']=secrets.choice(['五言一联','七言一联','长短句']) if flags['form'] else prior.get('form','七言一联')
        result['length']='固定两句：五言一联、七言一联或词式长短句两句'
    else:
        lengths=['短乐句：约10–16字','双乐句：约17–26字','长乐句：约27–36字'] if genre=='歌词' else ['极短：4–8字','短句：9–16字','长句：17–28字']
        result['length']=secrets.choice(lengths) if flags['form'] else prior.get('length',lengths[1])
        if genre=='歌词':result['lengthPolicy']='软范围，自然乐句优先；不凑字，不使用六字钩子档。'
        result['form']=secrets.choice(['单句推进','双句转折','物件起笔']) if flags['form'] else prior.get('form','自然表达')
    return result
