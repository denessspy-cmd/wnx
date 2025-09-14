"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  href?: string;
}

export function Logo({ size = "md", showText = true, href = "/dashboard" }: LogoProps) {
  // Size mappings
  const sizeMap = {
    sm: {
      logoSize: 32,
      textClass: "text-sm",
      containerClass: "gap-3",
    },
    md: {
      logoSize: 42,
      textClass: "text-xl",
      containerClass: "gap-4",
    },
    lg: {
      logoSize: 56,
      textClass: "text-2xl",
      containerClass: "gap-5",
    },
  };

  const { logoSize, textClass, containerClass } = sizeMap[size];

  const LogoContent = () => {
    const [bgImage, setBgImage] = useState('');

    useEffect(() => {
      setBgImage(`url('/book-image-new.jpg?v=${new Date().getTime()}')`);
    }, []);

    return (
      <>
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-red-500 rounded-full blur-xl opacity-70 group-hover:opacity-90 transition-opacity duration-200" />
          <div
            className="relative rounded-full overflow-hidden border-4 border-yellow-500 shadow-2xl group-hover:shadow-yellow-500/50"
            style={{
              width: logoSize * 2.5,
              height: logoSize * 2.5,
              backgroundImage: bgImage,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'brightness(1.2) contrast(1.2) saturate(1.3)',
              transition: 'all 0.3s ease',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/20 to-red-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
        </div>
        {showText && (
          <div className="flex flex-col">
            <span className={`${textClass} font-bold bg-gradient-to-r from-yellow-500 via-orange-500 to-red-600 bg-clip-text text-transparent`}>
              WNX Platform
            </span>
            <span className="text-xs font-medium bg-gradient-to-r from-yellow-400 to-red-500 bg-clip-text text-transparent hidden sm:block">Educational Excellence</span>
          </div>
        )}
      </>
    );
  }

  if (href) {
    return (
      <Link href={href} className={`group flex items-center ${containerClass} transition-all duration-200 hover:scale-110`}>
        <LogoContent />
      </Link>
    );
  }

  return (
    <div className={`flex items-center ${containerClass}`}>
      <LogoContent />
    </div>
  );
}