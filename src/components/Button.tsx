'use client';

import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'outline';
    isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    children,
    variant = 'primary',
    isLoading = false,
    className = '',
    ...props
}) => {
    const baseStyles = "px-6 py-3 font-bold font-pixel text-sm tracking-wider pixel-btn flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";

    const variants = {
        primary: "bg-pixel-blue text-white hover:bg-indigo-500",
        secondary: "bg-pixel-green text-white hover:bg-green-500",
        danger: "bg-pixel-red text-white hover:bg-red-500",
        outline: "bg-white text-black hover:bg-gray-100",
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${className}`}
            disabled={isLoading || props.disabled}
            {...props}
        >
            {isLoading ? (
                <>
                    <span className="animate-spin mr-2 animate-bounce">⏳</span>
                    LOADING...
                </>
            ) : children}
        </button>
    );
};
