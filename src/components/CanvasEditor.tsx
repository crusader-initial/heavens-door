"use client";

import React, { useEffect, useRef, useState } from "react";
import * as fabric from "fabric"; // fabric v6/7
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { 
  Pencil, 
  Eraser, 
  Trash, 
  Download, 
  Upload, 
  Wand2, 
  Share2, 
  Loader2,
  SprayCan,
  Square,
  Circle,
  Triangle,
  Type,
  MousePointer2
} from "lucide-react";
import { toast } from "sonner";
import { ChromePicker } from "react-color";

type ToolType = "select" | "pencil" | "spray" | "eraser";

export default function CanvasEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
  const [brushColor, setBrushColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(5);
  const [activeTool, setActiveTool] = useState<ToolType>("pencil");
  const [showColorPicker, setShowColorPicker] = useState(false);
  
  // AI & Publish State
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);

  // Initialize Canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      isDrawingMode: true,
      width: 800,
      height: 600,
      backgroundColor: "#ffffff",
    });

    setFabricCanvas(canvas);

    // Keyboard listener for delete
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length) {
          canvas.remove(...activeObjects);
          canvas.discardActiveObject();
          canvas.renderAll();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      canvas.dispose();
    };
  }, []);

  // Update Brush / Tool Settings
  useEffect(() => {
    if (!fabricCanvas) return;

    if (activeTool === "select") {
      fabricCanvas.isDrawingMode = false;
      return;
    }

    fabricCanvas.isDrawingMode = true;
    let brush: fabric.BaseBrush;

    if (activeTool === "spray") {
      brush = new fabric.SprayBrush(fabricCanvas);
    } else {
      brush = new fabric.PencilBrush(fabricCanvas);
    }

    // Configuration
    if (activeTool === "eraser") {
      brush.color = "#ffffff"; // Simple white eraser
      brush.width = brushSize * 2; // Make eraser bigger by default
    } else {
      brush.color = brushColor;
      brush.width = brushSize;
    }

    fabricCanvas.freeDrawingBrush = brush;
  }, [fabricCanvas, activeTool, brushColor, brushSize]);

  // Shape Handlers
  const addRectangle = () => {
    if (!fabricCanvas) return;
    const rect = new fabric.Rect({
      left: 100,
      top: 100,
      fill: brushColor,
      width: 60,
      height: 60,
    });
    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
    setActiveTool("select");
  };

  const addCircle = () => {
    if (!fabricCanvas) return;
    const circle = new fabric.Circle({
      left: 150,
      top: 100,
      fill: brushColor,
      radius: 30,
    });
    fabricCanvas.add(circle);
    fabricCanvas.setActiveObject(circle);
    setActiveTool("select");
  };

  const addTriangle = () => {
    if (!fabricCanvas) return;
    const triangle = new fabric.Triangle({
      left: 200,
      top: 100,
      fill: brushColor,
      width: 60,
      height: 60,
    });
    fabricCanvas.add(triangle);
    fabricCanvas.setActiveObject(triangle);
    setActiveTool("select");
  };

  const addText = () => {
    if (!fabricCanvas) return;
    const text = new fabric.IText("Double click to edit", {
      left: 100,
      top: 200,
      fontFamily: "Arial",
      fill: brushColor,
      fontSize: 20,
    });
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    setActiveTool("select");
  };

  const handleDeleteSelected = () => {
    if (!fabricCanvas) return;
    const activeObjects = fabricCanvas.getActiveObjects();
    if (activeObjects.length) {
      fabricCanvas.remove(...activeObjects);
      fabricCanvas.discardActiveObject();
      fabricCanvas.renderAll();
    }
  };

  const handleClear = () => {
    if (!fabricCanvas) return;
    fabricCanvas.clear();
    fabricCanvas.backgroundColor = "#ffffff";
    fabricCanvas.renderAll();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!fabricCanvas || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (f) => {
      const data = f.target?.result as string;
      fabric.FabricImage.fromURL(data).then((img) => {
        img.scaleToWidth(400);
        fabricCanvas.add(img);
        fabricCanvas.centerObject(img);
        fabricCanvas.setActiveObject(img);
        setActiveTool("select");
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt) return;
    setIsGenerating(true);
    
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      
      const data = await response.json();
      
      if (data.imageUrl) {
        fabric.FabricImage.fromURL(data.imageUrl).then((img) => {
          img.scaleToWidth(500);
          fabricCanvas?.add(img);
          fabricCanvas?.centerObject(img);
          setActiveTool("select");
          toast.success("AI Image generated!");
        });
      } else {
        toast.error("Failed to generate image");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error generating image");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!fabricCanvas || !title || !author) {
      toast.error("Please fill in all fields");
      return;
    }
    
    setIsPublishing(true);
    
    try {
      const dataUrl = fabricCanvas.toDataURL({
        format: "png",
        quality: 0.8,
        multiplier: 1,
      });
      
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          author,
          imageUrl: dataUrl,
        }),
      });
      
      if (response.ok) {
        toast.success("Published successfully!");
        setIsPublishDialogOpen(false);
        window.location.href = "/";
      } else {
        toast.error("Failed to publish");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error publishing");
    } finally {
      setIsPublishing(false);
    }
  };

  const downloadImage = () => {
    if (!fabricCanvas) return;
    const dataUrl = fabricCanvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier: 2
    });
    const link = document.createElement("a");
    link.download = "heavens-door-art.png";
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-6 h-[calc(100vh-4rem)]">
      {/* Sidebar Tools */}
      <Card className="w-full lg:w-80 flex-shrink-0 overflow-y-auto">
        <CardContent className="p-6 space-y-6">
          
          {/* Main Drawing Tools */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Drawing</h3>
            <div className="grid grid-cols-4 gap-2">
              <Button 
                variant={activeTool === "select" ? "default" : "outline"}
                size="icon"
                onClick={() => setActiveTool("select")}
                title="Select / Move"
              >
                <MousePointer2 className="h-4 w-4" />
              </Button>
              <Button 
                variant={activeTool === "pencil" ? "default" : "outline"}
                size="icon"
                onClick={() => setActiveTool("pencil")}
                title="Pencil"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button 
                variant={activeTool === "spray" ? "default" : "outline"}
                size="icon"
                onClick={() => setActiveTool("spray")}
                title="Spray"
              >
                <SprayCan className="h-4 w-4" />
              </Button>
              <Button 
                variant={activeTool === "eraser" ? "default" : "outline"}
                size="icon"
                onClick={() => setActiveTool("eraser")}
                title="Eraser (White Brush)"
              >
                <Eraser className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Shapes & Text */}
          <div className="space-y-4 pt-4 border-t">
            <h3 className="font-semibold text-lg">Shapes & Text</h3>
            <div className="grid grid-cols-4 gap-2">
              <Button variant="outline" size="icon" onClick={addRectangle} title="Rectangle">
                <Square className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={addCircle} title="Circle">
                <Circle className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={addTriangle} title="Triangle">
                <Triangle className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={addText} title="Text">
                <Type className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Style Settings */}
          {(activeTool === "pencil" || activeTool === "spray" || activeTool === "eraser") && (
            <div className="space-y-4 pt-4 border-t">
              <h3 className="font-semibold text-lg">
                {activeTool === "eraser" ? "Eraser Size" : "Brush Settings"}
              </h3>
              <div className="space-y-2">
                <Label>Size: {brushSize}px</Label>
                <Slider 
                  value={[brushSize]} 
                  onValueChange={(v) => setBrushSize(v[0])} 
                  min={1} 
                  max={100} 
                  step={1} 
                />
              </div>
              {activeTool !== "eraser" && (
                <div className="space-y-2">
                  <Label>Color</Label>
                  <div 
                    className="w-full h-10 rounded border cursor-pointer shadow-sm"
                    style={{ backgroundColor: brushColor }}
                    onClick={() => setShowColorPicker(!showColorPicker)}
                  />
                  {showColorPicker && (
                    <div className="absolute z-50 mt-2">
                      <div className="fixed inset-0" onClick={() => setShowColorPicker(false)} />
                      <ChromePicker 
                        color={brushColor} 
                        onChange={(c) => setBrushColor(c.hex)} 
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Utility Tools */}
          <div className="space-y-4 pt-4 border-t">
            <h3 className="font-semibold text-lg">Utility</h3>
            <div className="grid grid-cols-2 gap-2">
               <Button variant="outline" onClick={handleDeleteSelected} title="Delete Selected Object">
                 <Trash className="h-4 w-4 mr-2" /> Delete Selected
               </Button>
               <Button variant="outline" onClick={handleClear} title="Clear All">
                 <Trash className="h-4 w-4 mr-2 text-red-500" /> Clear All
               </Button>
            </div>
          </div>

          {/* AI & Upload */}
          <Tabs defaultValue="ai" className="pt-4 border-t">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="ai">AI Gen</TabsTrigger>
              <TabsTrigger value="upload">Upload</TabsTrigger>
            </TabsList>
            <TabsContent value="ai" className="space-y-2 mt-4">
               <Textarea 
                    placeholder="Describe what you want to generate..." 
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="min-h-[80px]"
                />
                <Button 
                    className="w-full" 
                    onClick={handleAiGenerate} 
                    disabled={isGenerating || !aiPrompt}
                >
                    {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2"/> : <Wand2 className="h-4 w-4 mr-2" />}
                    Generate
                </Button>
            </TabsContent>
            <TabsContent value="upload" className="mt-4">
              <Button variant="outline" className="w-full relative h-24 border-dashed">
                    <div className="flex flex-col items-center gap-2">
                        <Upload className="h-6 w-6" />
                        <span>Click to Upload Image</span>
                    </div>
                    <input 
                        type="file" 
                        accept="image/*" 
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        onChange={handleImageUpload}
                    />
                </Button>
            </TabsContent>
          </Tabs>

           {/* Final Actions */}
           <div className="space-y-4 pt-4 border-t">
             <div className="flex gap-2">
                <Button variant="outline" onClick={downloadImage} className="flex-1">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                </Button>
                
                <Dialog open={isPublishDialogOpen} onOpenChange={setIsPublishDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0">
                            <Share2 className="h-4 w-4 mr-2" />
                            Publish
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Publish to Community</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Title</Label>
                                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My Masterpiece" />
                            </div>
                            <div className="space-y-2">
                                <Label>Artist Name</Label>
                                <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Anonymous" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsPublishDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handlePublish} disabled={isPublishing}>
                                {isPublishing ? "Publishing..." : "Publish"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
             </div>
          </div>

        </CardContent>
      </Card>

      {/* Canvas Area */}
      <div className="flex-1 bg-gray-100 rounded-lg flex items-center justify-center overflow-auto border shadow-inner p-4 relative">
        <div className="bg-white shadow-lg">
             <canvas ref={canvasRef} />
        </div>
        <div className="absolute top-6 right-6 text-xs text-gray-400 bg-white/80 p-2 rounded pointer-events-none">
            {activeTool === "select" ? "Select Mode: Click objects to move/resize. Press Delete to remove." : "Drawing Mode"}
        </div>
      </div>
    </div>
  );
}
