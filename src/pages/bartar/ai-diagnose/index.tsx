import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Upload, Sprout, AlertTriangle, CheckCircle2, Loader2, ArrowLeft } from "lucide-react";

interface DiagnosisResult {
  disease: string;
  confidence: number;
  treatment: string;
  severity: "low" | "medium" | "high";
  organicRemedy: string;
}

const MOCK_RESULTS: Record<string, DiagnosisResult> = {
  "blight": { disease: "Late Blight (Phytophthora infestans)", confidence: 94, treatment: "Apply copper-based fungicide (e.g., Bordeaux mixture) every 7-10 days. Remove infected leaves.", severity: "high", organicRemedy: "Neem oil spray + garlic extract. Apply every 5 days." },
  "rust": { disease: "Leaf Rust (Puccinia)", confidence: 89, treatment: "Apply sulfur-based fungicide. Ensure proper spacing for air circulation.", severity: "medium", organicRemedy: "Baking soda solution (1 tsp/L water). Prune affected leaves." },
  "healthy": { disease: "Healthy Crop", confidence: 97, treatment: "No treatment needed. Continue regular maintenance.", severity: "low", organicRemedy: "Maintain compost tea application schedule." },
};

export default function AiDiagnoseBartarPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please select an image file.", variant: "destructive" });
      return;
    }
    setSelectedFile(file);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (ev) => setSelectedImage(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 2000));
    const diseases = Object.keys(MOCK_RESULTS);
    const randomDisease = diseases[Math.floor(Math.random() * diseases.length)];
    setResult(MOCK_RESULTS[randomDisease]);
    setAnalyzing(false);
    toast({ title: "Analysis complete", description: "AI diagnosis results are ready." });
  };

  const severityColor = result?.severity === "high" ? "destructive" : result?.severity === "medium" ? "secondary" : "default";
  const confidenceColor = result && result.confidence >= 90 ? "text-green-600" : result && result.confidence >= 70 ? "text-yellow-600" : "text-red-600";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold">AI Crop Diagnosis</h1>
          <p className="text-muted-foreground text-sm">Upload a photo for instant disease detection</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-primary" />
            Upload Crop Image
          </CardTitle>
          <CardDescription>Take or upload a clear photo of the affected leaves, stems, or fruits.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="border-2 border-dashed border-muted-foreground/20 rounded-xl p-12 text-center cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {selectedImage ? (
              <img src={selectedImage} alt="Selected crop" className="max-h-64 mx-auto rounded-lg object-contain" />
            ) : (
              <div className="space-y-3">
                <Upload className="h-12 w-12 text-muted-foreground/40 mx-auto" />
                <p className="text-sm font-medium">Click to upload or drag & drop</p>
                <p className="text-xs text-muted-foreground">JPG, PNG, WebP — Max 10MB</p>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
          </div>

          {selectedFile && !result && (
            <Button className="w-full" size="lg" onClick={handleAnalyze} disabled={analyzing}>
              {analyzing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sprout className="h-4 w-4 mr-2" />}
              {analyzing ? "Analyzing..." : "Analyze Crop Health"}
            </Button>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card className={result.disease === "Healthy Crop" ? "border-green-300" : "border-amber-300"}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {result.disease === "Healthy Crop" ? (
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              )}
              Diagnosis Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground">Disease</p>
                <p className="font-semibold mt-1">{result.disease}</p>
              </div>
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground">Confidence</p>
                <p className={`font-semibold mt-1 ${confidenceColor}`}>{result.confidence}%</p>
              </div>
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground">Severity</p>
                <Badge variant={severityColor} className="mt-1 capitalize">{result.severity}</Badge>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">Recommended Treatment</p>
                <p className="text-sm">{result.treatment}</p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                <p className="text-xs font-medium text-green-700 dark:text-green-400 mb-1">Organic / Natural Remedy</p>
                <p className="text-sm">{result.organicRemedy}</p>
              </div>
            </div>

            <Button variant="outline" className="w-full" onClick={() => { setSelectedImage(null); setSelectedFile(null); setResult(null); }}>
              Analyze Another Image
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
