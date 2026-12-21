import AppKit

func rgb(_ n:Int)->NSColor {
    return NSColor(srgbRed:CGFloat((n >> 16)&255)/255,green:CGFloat((n >> 8)&255)/255,blue:CGFloat(n&255)/255,alpha:1)
}
let sizes = [16,32,128,256,512]
for size in sizes {
    for scale in [1,2] {
        let side = size*scale
        let data=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:side,pixelsHigh:side,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
        NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:data)
        let context=NSGraphicsContext.current!.cgContext
        context.scaleBy(x:CGFloat(side)/1024,y:CGFloat(side)/1024)
        let base=NSBezierPath(roundedRect:NSRect(x:54,y:54,width:916,height:916),xRadius:218,yRadius:218)
        NSGradient(starting:rgb(0x080f15),ending:rgb(0x273845))!.draw(in:base,angle:75)
        base.lineWidth=9
        rgb(0x516679).setStroke()
        base.stroke()
        func polygon(_ color:Int,_ points:[(CGFloat,CGFloat)]) {
            let path=NSBezierPath()
            path.move(to:NSPoint(x:points[0].0,y:points[0].1))
            for p in points.dropFirst(){path.line(to:NSPoint(x:p.0,y:p.1))}
            path.close();rgb(color).setFill();path.fill()
        }
        polygon(0xf4e3cb,[(512,853),(823,702),(512,553),(201,702)])
        polygon(0xff5833,[(191,666),(493,519),(493,175),(191,329)])
        polygon(0xc82c19,[(833,666),(531,519),(531,175),(833,329)])
        polygon(0x172431,[(315,757),(400,799),(712,649),(633,611)])
        polygon(0x172431,[(631,566),(712,607),(712,467),(631,426)])
        polygon(0x182333,[(321,543),(363,521),(372,374),(312,404)])
        polygon(0x182333,[(313,361),(372,331),(372,284),(313,314)])
        NSGraphicsContext.current=nil
        let file = "icon_\(size)x\(size)"+(scale==2 ? "@2x" : "")+".png"
        try data.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[1]+"/"+file))
    }
}
