import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { PlayCircle, Clock, Plus, Minus, CheckCircle } from "lucide-react"

interface CourseProgressCardProps {
  id: string
  title: string
  description: string
  progress: number
  totalLessons: number
  completedLessons: number
  lastAccessed?: Date
  type: "tahseli" | "qudurat"
  completed?: boolean
  onProgressUpdate?: (courseId: string, progress: number, completed?: boolean) => void
}

export function CourseProgressCard({
  id,
  title,
  description,
  progress,
  totalLessons,
  completedLessons,
  lastAccessed,
  type,
  completed = false,
  onProgressUpdate,
}: CourseProgressCardProps) {
  
  const handleProgressChange = (newProgress: number) => {
    if (onProgressUpdate) {
      const isCompleted = newProgress >= 100
      onProgressUpdate(id, newProgress, isCompleted)
    }
  }
  
  const incrementProgress = () => {
    const newProgress = Math.min(progress + 10, 100)
    handleProgressChange(newProgress)
  }
  
  const decrementProgress = () => {
    const newProgress = Math.max(progress - 10, 0)
    handleProgressChange(newProgress)
  }
  
  const markAsCompleted = () => {
    handleProgressChange(100)
  }
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{title}</CardTitle>
            <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
          </div>
          <div className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
            {type === "tahseli" ? "Tahseli" : "Qudurat"}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              {completedLessons} of {totalLessons} lessons
            </span>
            {lastAccessed && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {lastAccessed.toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
        <div className="space-y-2">
          {onProgressUpdate && (
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={decrementProgress}
                disabled={progress <= 0}
                className="flex-1"
              >
                <Minus className="h-3 w-3" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={incrementProgress}
                disabled={progress >= 100}
                className="flex-1"
              >
                <Plus className="h-3 w-3" />
              </Button>
              {!completed && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={markAsCompleted}
                  className="flex-1"
                >
                  <CheckCircle className="h-3 w-3" />
                </Button>
              )}
            </div>
          )}
          <Link href={`/courses/${id}`}>
            <Button className="w-full" size="sm">
              <PlayCircle className="h-4 w-4 mr-2" />
              {completed ? 'Review Course' : 'Continue Learning'}
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
