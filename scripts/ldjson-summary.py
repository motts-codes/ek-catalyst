import sys,re,json
h=sys.stdin.read(); page=sys.argv[1]
print(f'== {page}')
for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S):
    try: d=json.loads(m)
    except Exception as e: print('   <unparseable>', m[:100]); continue
    nodes=d.get('@graph') or [d]
    for n in nodes:
        t=n.get('@type'); line=f'   {t}'
        if t=='BreadcrumbList': line+=' '+' > '.join(f"{i['name']}{'' if 'item' in i else '*'}" for i in n['itemListElement'])
        elif t in('OnlineStore','WebSite'): line+=f" id={n.get('@id')} tel={n.get('telephone','')} addr={json.dumps(n.get('address',{}).get('streetAddress',''))}"
        elif t=='FAQPage': line+=f" ({len(n['mainEntity'])} q)"
        elif t=='Product': line+=f" id={n.get('@id')} url={n.get('url')} brand={json.dumps(n.get('brand',{}).get('url'))} img={str(n.get('image'))[:70]} offers={json.dumps(n.get('offers','-'))[:170]} reviews={len(n.get('review',[]))}"
        elif t=='HomeAndConstructionBusiness': line+=f" {n['name']} tel={n['telephone']} geo={n['geo']['latitude']} hours={json.dumps(n['openingHoursSpecification'])[:120]} img={n['image'][:60]}"
        elif t=='VideoObject': line+=f" {n['name']} | {n['uploadDate']} {n['duration']} {n['thumbnailUrl'][-30:]}"
        elif t in('WebPage','AboutPage','ContactPage','CollectionPage'): line+=f" {n['url']} items={len(n.get('mainEntity',{}).get('itemListElement',[]))} about={'about' in n} bc={'breadcrumb' in n}"
        else: line+=' '+json.dumps(n)[:120]
        print(line)
