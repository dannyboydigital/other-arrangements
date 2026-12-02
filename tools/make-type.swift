import Foundation
import AppKit
import CoreText

struct Entry: Decodable { let id:String; let title:String }
struct Book: Decodable { let looks:[Entry]; let palettes:[Entry]; let themes:[Entry] }
let root=CommandLine.arguments[1]
let handFont="NothingYouCouldDo"
var fontError:Unmanaged<CFError>?
guard CTFontManagerRegisterFontsForURL(URL(fileURLWithPath:root+"/assets/fonts/NothingYouCouldDo.ttf") as CFURL,.process,&fontError) else { fatalError("Cannot register the lookbook handwriting") }
let book=try JSONDecoder().decode(Book.self,from:Data(contentsOf:URL(fileURLWithPath:root+"/book-data.json")))
func number(_ value:CGFloat)->String { String(format:"%.2f",Double(value)) }
func outline(_ value:String,_ name:String,_ size:CGFloat,_ colour:String)->(String,CGFloat,CGFloat) {
  let font=CTFontCreateWithName(name as CFString,size,nil)
  let attr=NSAttributedString(string:value,attributes:[NSAttributedString.Key(kCTFontAttributeName as String):font])
  let line=CTLineCreateWithAttributedString(attr)
  var ascent:CGFloat=0,descent:CGFloat=0,leading:CGFloat=0
  let width=CGFloat(CTLineGetTypographicBounds(line,&ascent,&descent,&leading))+10
  let height=ascent+descent+14
  let path=CGMutablePath()
  for run in CTLineGetGlyphRuns(line) as! [CTRun] {
    let count=CTRunGetGlyphCount(run)
    var glyphs=Array(repeating:CGGlyph(0),count:count),positions=Array(repeating:CGPoint.zero,count:count)
    CTRunGetGlyphs(run,CFRange(location:0,length:0),&glyphs)
    CTRunGetPositions(run,CFRange(location:0,length:0),&positions)
    for i in 0..<count {
      if let glyph=CTFontCreatePathForGlyph(font,glyphs[i],nil) {
        path.addPath(glyph,transform:CGAffineTransform(translationX:positions[i].x+5,y:positions[i].y))
      }
    }
  }
  var commands=""
  path.applyWithBlock { pointer in
    let element=pointer.pointee,p=element.points
    switch element.type {
      case .moveToPoint:commands+="M\(number(p[0].x)) \(number(p[0].y))"
      case .addLineToPoint:commands+="L\(number(p[0].x)) \(number(p[0].y))"
      case .addQuadCurveToPoint:commands+="Q\(number(p[0].x)) \(number(p[0].y)) \(number(p[1].x)) \(number(p[1].y))"
      case .addCurveToPoint:commands+="C\(number(p[0].x)) \(number(p[0].y)) \(number(p[1].x)) \(number(p[1].y)) \(number(p[2].x)) \(number(p[2].y))"
      case .closeSubpath:commands+="Z"
      @unknown default:break
    }
  }
  return ("<g transform=\"translate(0,\(number(ascent+7))) scale(1,-1)\"><path fill=\"\(colour)\" d=\"\(commands)\"/></g>",width,height)
}
func svg(_ text:String,_ file:String,_ font:String="NothingYouCouldDo",_ size:CGFloat=35,_ colour:String="#202020") throws {
  let (content,w,h)=outline(text,font,size,colour)
  try "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"\(number(w))\" height=\"\(number(h))\" viewBox=\"0 0 \(number(w)) \(number(h))\">\(content)</svg>".write(toFile:root+"/"+file,atomically:true,encoding:.utf8)
}
for folder in ["assets/captions","assets/headings"] { try FileManager.default.createDirectory(atPath:root+"/"+folder,withIntermediateDirectories:true) }
for look in book.looks { try svg(look.title,"assets/captions/\(look.id).svg") }
for heading in book.palettes+book.themes { try svg(heading.title,"assets/headings/\(heading.id).svg",handFont,50,"#f4f4f1") }
try svg("Underneath","assets/underneath-label.svg",handFont,30)
try svg("Open","assets/open-label.svg",handFont,30)
let (first,w1,h1)=outline("OTHER","Impact",80,"#ffffff"), (second,w2,h2)=outline("ARRANGEMENTS","Impact",80,"#ffffff")
let width=max(w1,w2),height=h1+h2-14
let wordmark="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"\(number(width))\" height=\"\(number(height))\" viewBox=\"0 0 \(number(width)) \(number(height))\">\(first)<g transform=\"translate(0,\(number(h1-14)))\">\(second)</g></svg>"
try wordmark.write(toFile:root+"/assets/wordmark.svg",atomically:true,encoding:.utf8)
print("Outlined \(book.looks.count) handwritten captions and all headings; no font download required.")
