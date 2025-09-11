import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PlayCircle, Clock, BookOpen, Users } from "lucide-react"

interface CourseCardProps {
  id: string
  title: string
  description: string
  imageUrl?: string
  progress?: number
  totalLessons: number
  completedLessons?: number
  duration?: string
  instructor?: string
  difficulty?: "Beginner" | "Intermediate" | "Advanced"
  isEnrolled?: boolean
  type: "tahseli" | "qudurat"
}

export function CourseCard({
  id,
  title,
  description,
  imageUrl,
  progress = 0,
  totalLessons,
  completedLessons = 0,
  duration,
  instructor,
  difficulty = "Beginner",
  isEnrolled = false,
  type,
}: CourseCardProps) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-200 overflow-hidden">
      {/* Course Image */}
      <div className="relative h-48 bg-gradient-to-br from-primary/10 to-secondary/10 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl || "/placeholder.svg"}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-16 w-16 text-primary/40" />
          </div>
        )}
        <div className="absolute top-3 left-3">
          <Badge variant={type === "tahseli" ? "default" : "secondary"}>
            {type === "tahseli" ? "Tahseli" : "Qudurat"}
          </Badge>
        </div>
        <div className="absolute top-3 right-3">
          <Badge variant="outline" className="bg-background/80 backdrop-blur-sm">
            {difficulty}
          </Badge>
        </div>
      </div>

      <CardHeader className="pb-3">
        <CardTitle className="text-lg line-clamp-2 group-hover:text-primary transition-colors">{title}</CardTitle>
        <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Course Stats */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <BookOpen className="h-4 w-4" />
            <span>{totalLessons} lessons</span>
          </div>
          {duration && (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{duration}</span>
            </div>
          )}
          {instructor && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{instructor}</span>
            </div>
          )}
        </div>

        {/* Progress Bar (if enrolled) */}
        {isEnrolled && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {completedLessons} of {totalLessons} lessons completed
            </p>
          </div>
        )}

        {/* Action Button */}
        <Link href={`/courses/${id}?type=${type}`} className="block">
          <Button className="w-full" variant={isEnrolled ? "default" : "outline"}>
            <PlayCircle className="h-4 w-4 mr-2" />
            {isEnrolled ? "Continue Learning" : "Start Course"}
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
