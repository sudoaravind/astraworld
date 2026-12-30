"""Substitute the fine carving and roof timbers with their larger silhouettes."""
from loom import *
def outline():
    section(1,'Foundation')
    for z,h,w,d,c in [(-.57,.51,16.95,14.87,'a96d52'),(-.061,.198,17.1,15,'granite'),(.135,.136,16.16,14.04,'granite')]:
        box(0,0,w,d,z,h,c,'stone',8)
    q=octrect(0,0,16.16,14.04,deck,.025)
    face(q,'paint',uv=[region('deck')(.5+p.x*118/2032,.5-p.y*118/2032) for p in q],kind=3)
    for x,y in [(x,y) for x in (-5.94,-3.14,3.14,5.94) for y in (-4.98,4.98)]+[(x,y) for x in (-5.94,5.94) for y in (-2.56,2.56)]:
        box(x,y,.93,.93,deck,.212,'granite','stone')
        turn((x,y,0),[(.48,.41,'granite'),(.81,.338,'granite'),(.90,.34,'gold'),(1,.264,'red'),(1.6,.25,'cd6b3a'),(2.28,.243,'cd6b3a'),(2.8,.232,'cd6b3a'),(2.93,.29,'gold'),(3.1,.302,'jade'),(3.37,.47,'copper')],8)
        box(x,y,.92,.92,3.34,.153,'gold')
        for i in (-1,1):box(x,y,1.25+.7*i,1.25-.7*i,3.49,.48,'a43522')
    for side,u,v,k in directions():
        x,y=(4.98,5.94) if k else (5.94,4.98)
        p=v*y+Z*4.22
        bar(p-u*(x+.25),p+u*(x+.25),.42,.54,'teak',div=9)
        p=v*y+Z*4.87
        bar(p-u*x,p+u*x,.26,.83,'umber',div=8)
