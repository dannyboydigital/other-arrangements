import Foundation
import AppKit
import PDFKit

let args=CommandLine.arguments
let input=args[1],proof=args[2],dist=args[3]
let report=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:proof))) as! [String:Any]
let mapping=report["pageMap"] as! [String:Int]
guard let pdf=PDFDocument(url:URL(fileURLWithPath:input)) else{fatalError("Cannot open lookbook")}
let folder=dist+"/assets/pages"
try FileManager.default.createDirectory(atPath:folder,withIntermediateDirectories:true)
for (id,index) in mapping {
  guard let page=pdf.page(at:index) else{fatalError("Missing PDF page for \(id)")}
  let picture=page.thumbnail(of:NSSize(width:675,height:1050),for:.mediaBox)
  guard let tiff=picture.tiffRepresentation,let bitmap=NSBitmapImageRep(data:tiff),let data=bitmap.representation(using:.jpeg,properties:[.compressionFactor:0.86]) else{fatalError("Cannot render \(id)")}
  try data.write(to:URL(fileURLWithPath:folder+"/"+id+".jpg"))
}
print("Exported \(mapping.count) actual PDF page previews at 675 × 1050")
