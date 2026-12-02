import Foundation
import AppKit
import CoreGraphics
import ImageIO
import PDFKit
import CoreText

struct Under:Decodable { let image:String; let items:[String];let label:String? }
struct Look:Decodable { let id:String,title:String,collection:String,palette:String,image:String,why:String,wear:String; let items:[String],related:[String]; let tilt:Double; let theme:String?; let underneath:Under?;let alternative:Under? }
struct Piece:Decodable { let id:String,name:String,label:String,category:String }
struct Palette:Decodable { let id:String,title:String }
struct Source:Decodable { let label:String,url:String }
struct Theme:Decodable { let id:String,title:String,scene:String,designer:String,intro:String,styling:String; let sources:[Source] }
struct Book:Decodable { let looks:[Look],pieces:[Piece],palettes:[Palette],themes:[Theme];let pinned:[String]? }
struct Page { let kind:String; var collection:String=""; var id:String=""; var ids:[String]=[] }
struct Jump { let page:Int,rect:CGRect,target:Int }
struct URLJump { let page:Int,rect:CGRect,url:String }
let root=CommandLine.arguments[1],output=CommandLine.arguments[2],proof=CommandLine.arguments.contains("--proof")
let book=try JSONDecoder().decode(Book.self,from:Data(contentsOf:URL(fileURLWithPath:root+"/book-data.json")))
let coreCount=book.looks.filter{$0.collection=="core"}.count,exploreCount=book.looks.filter{$0.collection=="explore"}.count,pinned=book.pinned ?? []
var fontError:Unmanaged<CFError>?
guard CTFontManagerRegisterFontsForURL(URL(fileURLWithPath:root+"/assets/fonts/NothingYouCouldDo.ttf") as CFURL,.process,&fontError) else {fatalError("Cannot register the lookbook handwriting")}
let by=Dictionary(uniqueKeysWithValues:book.looks.map{($0.id,$0)}),pieces=Dictionary(uniqueKeysWithValues:book.pieces.map{($0.id,$0)})
var pages:[Page]=[Page(kind:"cover")]
func chunks(_ list:[String],_ count:Int)->[[String]] { stride(from:0,to:list.count,by:count).map{Array(list[$0..<min($0+count,list.count)])} }
if proof { pages += [Page(kind:"look",id:"tartan-softened"),Page(kind:"look",id:"blue-print")] }
else {
  for collection in ["core","explore"] {
    if collection=="explore" { pages.append(Page(kind:"explore")) }
    if collection=="core" {for id in pinned {pages.append(Page(kind:"look",collection:collection,id:id))}}
    for palette in book.palettes {
      let ids=book.looks.filter{$0.collection==collection && $0.palette==palette.id}.map{$0.id}
      for group in chunks(ids,6) { pages.append(Page(kind:"index",collection:collection,id:palette.id,ids:group)) }
      for id in ids where !(collection=="core" && pinned.contains(id)) { pages.append(Page(kind:"look",collection:collection,id:id)) }
    }
  }
  for theme in book.themes { pages.append(Page(kind:"theme",id:theme.id,ids:book.looks.filter{$0.theme==theme.id}.map{$0.id})) }
  for category in ["Tops","Knitwear","Outerwear","Bottoms","Accessories","Shoes","Bags"] {
    let ids=book.pieces.filter{$0.category==category}.sorted{$0.label.localizedCaseInsensitiveCompare($1.label) == .orderedAscending}.map{$0.id}
    for group in chunks(ids,11) { pages.append(Page(kind:"pieces",id:category,ids:group)) }
  }
}
var lookPage:[String:Int]=[:],palettePage:[String:Int]=[:],themePage:[String:Int]=[:]
var explorePage=0
var piecesPage=0
for (i,p) in pages.enumerated() {
  if p.kind=="look" { lookPage[p.id]=i }
  if p.kind=="index" && palettePage[p.collection+":"+p.id]==nil { palettePage[p.collection+":"+p.id]=i }
  if p.kind=="theme" { themePage[p.id]=i }
  if p.kind=="explore" { explorePage=i }
  if p.kind=="pieces" && piecesPage==0 { piecesPage=i }
}
if !proof {
  for look in book.looks {
    guard FileManager.default.fileExists(atPath:root+"/"+look.image) else { fatalError("Missing outfit: \(look.id)") }
    if let under=look.underneath { guard FileManager.default.fileExists(atPath:root+"/"+under.image) else { fatalError("Missing underneath: \(look.id)") } }
    if let alt=look.alternative { guard FileManager.default.fileExists(atPath:root+"/"+alt.image) else { fatalError("Missing alternate view: \(look.id)") } }
  }
}
let W:CGFloat=540,H:CGFloat=840;var box=CGRect(x:0,y:0,width:W,height:H)
let black=NSColor.black,white=NSColor.white,ink=NSColor(calibratedWhite:0.12,alpha:1),muted=NSColor(calibratedWhite:0.72,alpha:1)
let temporary=output+".working.pdf"
guard let consumer=CGDataConsumer(url:URL(fileURLWithPath:temporary) as CFURL),let ctx=CGContext(consumer:consumer,mediaBox:&box,nil) else { fatalError("Cannot create PDF") }
var pageNumber=0,jumps:[Jump]=[],urls:[URLJump]=[],warnings:[String]=[],images:[String:CGImage]=[:]
func font(_ size:CGFloat,_ hand:Bool=false)->NSFont { hand ? NSFont(name:"NothingYouCouldDo",size:size)! : NSFont.systemFont(ofSize:size) }
func text(_ value:String,_ x:CGFloat,_ top:CGFloat,_ width:CGFloat,_ height:CGFloat,_ size:CGFloat,_ hand:Bool=false,_ colour:NSColor=white,center:Bool=false) {
  let p=NSMutableParagraphStyle();p.lineSpacing=1.5;if center {p.alignment = .center}
  let a=NSAttributedString(string:value,attributes:[.font:font(size,hand),.foregroundColor:colour,.paragraphStyle:p])
  let bounds=a.boundingRect(with:CGSize(width:width,height:10000),options:[.usesLineFragmentOrigin,.usesFontLeading])
  if bounds.height>height+3 {warnings.append("Page \(pageNumber+1): \(value)")}
  a.draw(with:NSRect(x:x,y:H-top-height,width:width,height:height),options:[.usesLineFragmentOrigin,.usesFontLeading])
}
func impact(_ value:String,_ x:CGFloat,_ top:CGFloat,_ size:CGFloat) { NSAttributedString(string:value,attributes:[.font:NSFont(name:"Impact",size:size) ?? font(size),.foregroundColor:white]).draw(at:NSPoint(x:x,y:H-top-size*1.15)) }
func image(_ file:String,_ x:CGFloat,_ top:CGFloat,_ width:CGFloat,_ height:CGFloat) {
  var picture=images[file]
  if picture==nil { guard let source=CGImageSourceCreateWithURL(URL(fileURLWithPath:root+"/"+file) as CFURL,nil),let im=CGImageSourceCreateImageAtIndex(source,0,[kCGImageSourceShouldCache:false] as CFDictionary) else {fatalError("Cannot read \(file)")};picture=im;images[file]=im }
  let im=picture!,scale=min(width/CGFloat(im.width),height/CGFloat(im.height)),w=CGFloat(im.width)*scale,h=CGFloat(im.height)*scale
  ctx.draw(im,in:CGRect(x:x+(width-w)/2,y:H-top-height+(height-h)/2,width:w,height:h))
}
func jump(_ x:CGFloat,_ top:CGFloat,_ width:CGFloat,_ height:CGFloat,_ target:Int?) { if let target=target {jumps.append(Jump(page:pageNumber,rect:CGRect(x:x,y:H-top-height,width:width,height:height),target:target))} }
func link(_ value:String,_ x:CGFloat,_ top:CGFloat,_ target:Int?,_ size:CGFloat=13.5) -> CGFloat {
  let width=(value as NSString).size(withAttributes:[.font:font(size)]).width
  text(value,x,top,width+3,24,size)
  ctx.setStrokeColor(muted.cgColor);ctx.setLineWidth(0.6);ctx.move(to:CGPoint(x:x,y:H-top-20));ctx.addLine(to:CGPoint(x:x+width,y:H-top-20));ctx.strokePath()
  jump(x-3,top-4,width+6,30,target);return width
}
func centeredLinks(_ values:[(String,Int?)],_ top:CGFloat,_ size:CGFloat=13.5) {
  let widths=values.map{($0.0 as NSString).size(withAttributes:[.font:font(size)]).width},gap:CGFloat=24
  let total=widths.reduce(0,+)+CGFloat(max(0,widths.count-1))*gap;var x=(W-total)/2
  for (i,value) in values.enumerated() { _=link(value.0,x,top,value.1,size);x+=widths[i]+gap }
}
func card(_ file:String,_ title:String,_ x:CGFloat,_ top:CGFloat,_ width:CGFloat,_ photoH:CGFloat,_ captionH:CGFloat,_ size:CGFloat,_ angle:Double=0) {
  let inset:CGFloat=width>300 ? 14:8,height=photoH+2*inset+captionH,cx=x+width/2,cy=H-top-height/2
  ctx.saveGState();ctx.translateBy(x:cx,y:cy);ctx.rotate(by:CGFloat(angle*Double.pi/180));ctx.translateBy(x:-cx,y:-cy)
  ctx.setFillColor(white.cgColor);ctx.fill(CGRect(x:x,y:H-top-height,width:width,height:height))
  image(file,x+inset,top+inset,width-2*inset,photoH)
  let captionWidth=width-2*inset-10,captionHeight=captionH-3,paragraph=NSMutableParagraphStyle();paragraph.lineSpacing=1.5
  var captionSize=size
  while captionSize>9 {
    let label=NSAttributedString(string:title,attributes:[.font:font(captionSize,true),.paragraphStyle:paragraph])
    if label.boundingRect(with:CGSize(width:captionWidth,height:10000),options:[.usesLineFragmentOrigin,.usesFontLeading]).height<=captionHeight {break}
    captionSize-=0.5
  }
  text(title,x+inset+5,top+inset+photoH+10,captionWidth,captionHeight,captionSize,true,ink)
  ctx.restoreGState()
}
func cover() {
  impact("OTHER",30,22,60);impact("ARRANGEMENTS",30,87,47)
  var x:CGFloat=32
  for p in book.palettes {let w=link(p.title,x,166,palettePage["core:"+p.id],15);x+=w+24}
  let ids=["christmas-after-dark","shearling-shadow","shearling-blue","red-thread","patch-notes","blue-print"]
  for (i,id) in ids.enumerated() {let l=by[id]!,x:CGFloat=34+CGFloat(i%3)*163,top:CGFloat=223+CGFloat(i/3)*280;card(l.image,l.title,x,top,147,176,45,16,l.tilt);jump(x-5,top-5,157,247,lookPage[id])}
  centeredLinks([("The edit / \(coreCount)",pinned.first.flatMap{lookPage[$0]} ?? palettePage["core:black"]),("Further out / \(exploreCount)",explorePage),("Pieces / \(book.pieces.count)",piecesPage)],780,14)
}
func paletteIndex(_ page:Page) {
  let palette=book.palettes.first{$0.id==page.id}!
  text(page.collection=="core" ? "The edit" : "Further out",32,22,450,28,17)
  text(palette.title,30,63,475,68,47,true)
  var x:CGFloat=32
  for p in book.palettes {let w=link(p.title,x,134,palettePage[page.collection+":"+p.id],14);x+=w+23}
  for (i,id) in page.ids.enumerated() {let l=by[id]!,x:CGFloat=34+CGFloat(i%3)*163,top:CGFloat=185+CGFloat(i/3)*283;card(l.image,l.title,x,top,147,187,48,14,l.tilt);jump(x-5,top-5,157,263,lookPage[id])}
  centeredLinks([("Other Arrangements",0),(page.collection=="core" ? "Further out" : "The edit",page.collection=="core" ? explorePage:palettePage["core:black"])],795)
}
func lookPageDrawing(_ l:Look) {
  if let under=l.underneath ?? l.alternative {
    let available:CGFloat=302
    var size:CGFloat=26
    while (l.title as NSString).size(withAttributes:[.font:font(size,true)]).width>available && size>19 {size-=0.5}
    card(l.image,l.title,25,45,340,468,56,size,l.tilt)
    card(under.image,under.label ?? "Underneath",385,225,134,177,37,16,1.4)
  } else {card(l.image,l.title,63,21,414,579,59,31,l.tilt)}
  let names=l.items.compactMap{pieces[$0]?.label}.joined(separator:" · ")
  text(names,56,711,428,55,13.5,false,muted,center:true)
  let palette=book.palettes.first{$0.id==l.palette}!.title
  var first=[("More in "+palette,palettePage[l.collection+":"+l.palette])]
  if let theme=l.theme,let t=book.themes.first(where:{$0.id==theme}) {first.append((t.title,themePage[theme]))}
  centeredLinks(first,775)
  centeredLinks(l.related.map{(by[$0]!.title,lookPage[$0])},804)
}
func exploreIndex() {
  impact("FURTHER OUT",30,28,48)
  text("\(exploreCount) arrangements",32,99,450,30,19,true)
  var x:CGFloat=32
  for p in book.palettes {let w=link(p.title,x,151,palettePage["explore:"+p.id],15);x+=w+24}
  for (i,t) in book.themes.enumerated() {
    let top:CGFloat=225+CGFloat(i)*65
    text(t.title,33,top,450,38,28,true)
    text(t.scene+" · "+t.designer,35,top+35,460,25,13.5,false,muted)
    jump(28,top-4,482,63,themePage[t.id])
  }
  centeredLinks([("The edit / \(coreCount)",pinned.first.flatMap{lookPage[$0]} ?? palettePage["core:black"]),("Other Arrangements",0)],797)
}
func themeIndex(_ page:Page) {
  let theme=book.themes.first{$0.id==page.id}!
  text(theme.title,30,22,480,56,38,true)
  text(theme.scene+" · "+theme.designer,32,78,475,27,14,false,muted)
  text(theme.intro,32,110,475,35,17,true)
  for (i,id) in page.ids.enumerated() {
    let l=by[id]!,x:CGFloat=30+CGFloat(i%4)*123,top:CGFloat=162+CGFloat(i/4)*201
    card(l.image,l.title,x,top,108,132,43,12.5,l.tilt);jump(x-3,top-3,114,198,lookPage[id])
  }
  let sources=Array(theme.sources.prefix(2));var top:CGFloat=784
  for s in sources {let label=s.label.replacingOccurrences(of:" — official notes",with:"").replacingOccurrences(of:" — official Paris Fashion Week lookbook",with:"").replacingOccurrences(of:" — Vogue runway review",with:"");text(label,32,top,470,23,12.5,false,muted);urls.append(URLJump(page:pageNumber,rect:CGRect(x:30,y:H-top-23,width:480,height:24),url:s.url));top+=23}
}
func piecesIndex(_ page:Page) {
  text("Pieces",32,23,450,28,17)
  text(page.id,30,64,475,60,43,true)
  for (i,id) in page.ids.enumerated() {
    let piece=pieces[id]!,top:CGFloat=148+CGFloat(i)*57
    let uses=book.looks.filter{$0.items.contains(id)}
    text(piece.label,32,top,385,27,17)
    text("\(uses.count) \(uses.count==1 ? "look":"looks")",438,top+1,70,25,13,false,muted)
    var x:CGFloat=33
    for look in uses.prefix(2) {x += link(look.title,x,top+27,lookPage[look.id],12.5)+22}
  }
  centeredLinks([("The edit",palettePage["core:black"]),("Further out",explorePage),("Other Arrangements",0)],800,13)
}
for (i,page) in pages.enumerated() {
  pageNumber=i;ctx.beginPDFPage(nil);ctx.setFillColor(black.cgColor);ctx.fill(box)
  NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(cgContext:ctx,flipped:false)
  switch page.kind {case "cover":cover();case "index":paletteIndex(page);case "look":lookPageDrawing(by[page.id]!);case "explore":exploreIndex();case "theme":themeIndex(page);case "pieces":piecesIndex(page);default:break}
  NSGraphicsContext.restoreGraphicsState();ctx.endPDFPage()
}
ctx.closePDF()
guard let pdf=PDFDocument(url:URL(fileURLWithPath:temporary)) else {fatalError("Cannot reopen PDF")}
pdf.documentAttributes=[PDFDocumentAttribute.titleAttribute:"Other Arrangements",PDFDocumentAttribute.subjectAttribute:"\(coreCount) core looks, \(exploreCount) explorations, \(book.pieces.count) pieces and \(book.looks.filter{$0.underneath != nil}.count) bag-free underneath views"]
for j in jumps {let a=PDFAnnotation(bounds:j.rect,forType:.link,withProperties:nil),border=PDFBorder();border.lineWidth=0;a.border=border;a.action=PDFActionGoTo(destination:PDFDestination(page:pdf.page(at:j.target)!,at:CGPoint(x:0,y:H)));pdf.page(at:j.page)!.addAnnotation(a)}
for j in urls {if let url=URL(string:j.url) {let a=PDFAnnotation(bounds:j.rect,forType:.link,withProperties:nil),border=PDFBorder();border.lineWidth=0;a.border=border;a.action=PDFActionURL(url:url);pdf.page(at:j.page)!.addAnnotation(a)}}
let outline=PDFOutline()
for (index,collection) in ["core","explore"].enumerated() {
  let section=PDFOutline();section.label=collection=="core" ? "The edit / \(coreCount)":"Further out / \(exploreCount)"
  if let target=collection=="core" ? (pinned.first.flatMap{lookPage[$0]} ?? palettePage["core:black"]):Optional(explorePage) {section.destination=PDFDestination(page:pdf.page(at:target)!,at:CGPoint(x:0,y:H))}
  for (pindex,palette) in book.palettes.enumerated() {
    let group=PDFOutline();group.label=palette.title
    if let target=palettePage[collection+":"+palette.id] {group.destination=PDFDestination(page:pdf.page(at:target)!,at:CGPoint(x:0,y:H))}
    for look in book.looks.filter({$0.collection==collection && $0.palette==palette.id}) {if let target=lookPage[look.id] {let leaf=PDFOutline();leaf.label=look.title;leaf.destination=PDFDestination(page:pdf.page(at:target)!,at:CGPoint(x:0,y:H));group.insertChild(leaf,at:group.numberOfChildren)}}
    section.insertChild(group,at:pindex)
  }
  outline.insertChild(section,at:index)
}
pdf.outlineRoot=outline
if !proof {
  let section=PDFOutline();section.label="Pieces / \(book.pieces.count)";section.destination=PDFDestination(page:pdf.page(at:piecesPage)!,at:CGPoint(x:0,y:H))
  for (i,p) in pages.enumerated() where p.kind=="pieces" {
    let leaf=PDFOutline();leaf.label=p.id;leaf.destination=PDFDestination(page:pdf.page(at:i)!,at:CGPoint(x:0,y:H));section.insertChild(leaf,at:section.numberOfChildren)
  }
  outline.insertChild(section,at:outline.numberOfChildren)
}
guard pdf.write(to:URL(fileURLWithPath:output)) else {fatalError("Cannot save PDF")}
try FileManager.default.removeItem(atPath:temporary)
let audit:[String:Any]=["pages":pdf.pageCount,"looks":proof ? 2:book.looks.count,"underneath":proof ? 1:book.looks.filter{$0.underneath != nil}.count,"links":jumps.count+urls.count,"warnings":warnings,"pageMap":lookPage]
try JSONSerialization.data(withJSONObject:audit,options:.prettyPrinted).write(to:URL(fileURLWithPath:output+".proof.json"))
print("Other Arrangements: \(pdf.pageCount) pages, \(jumps.count+urls.count) links, warnings: \(warnings)")
