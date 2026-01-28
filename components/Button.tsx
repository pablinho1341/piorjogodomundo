import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', children, ...props }) => {
  const baseStyle = "px-6 py-2 font-bold text-2xl uppercase tracking-widest transition-transform transform active:scale-95 shadow-lg border-b-4 border-r-4 active:border-b-0 active:border-r-0 active:translate-y-1 font-['VT323']";
  
  const variants = {
    primary: "bg-emerald-600 text-white border-emerald-900 hover:bg-emerald-500 shadow-emerald-900/50",
    secondary: "bg-slate-600 text-slate-200 border-slate-900 hover:bg-slate-500 shadow-slate-900/50",
    danger: "bg-red-700 text-white border-red-900 hover:bg-red-600 shadow-red-900/50",
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export default Button;