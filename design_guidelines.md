{
  "product": {
    "app_name": "Dhvani",
    "tagline": "Handwritten Punjabi poetry → accurate Gurmukhi text → meanings in many languages → authentic Punjabi audio & video.",
    "brand_attributes": [
      "literary",
      "warm",
      "craft-rooted (paper/ink/phulkari)",
      "trustworthy (accuracy-first)",
      "efficient (150+ poems, budget-aware)",
      "creator-ready (social export)"
    ],
    "north_star_actions": [
      "Upload poem photo",
      "Lock verified Gurmukhi transcription",
      "Generate translations + meaning",
      "Generate Punjabi recitation audio (multiple takes)",
      "Generate social-ready video (9:16 / 16:9)",
      "Export bundle (zip + captions)"
    ]
  },

  "visual_personality": {
    "style_fusion": [
      "Editorial literary studio (serif hierarchy, generous whitespace)",
      "Modern dashboard clarity (cards, chips, tables, filters)",
      "Punjabi craft accents (Phulkari-inspired geometry used sparingly as trims/dividers)",
      "Paper-and-ink tactility (subtle grain overlay, warm parchment surfaces)"
    ],
    "do_not": [
      "No generic neon SaaS look",
      "No purple (AI chat restriction)",
      "No heavy full-screen patterns (motifs must be subtle)",
      "No transparent card backgrounds (must work in light/dark)"
    ]
  },

  "design_tokens": {
    "css_custom_properties": {
      "notes": "Implement by replacing :root and .dark tokens in /app/frontend/src/index.css. Keep HSL format for shadcn compatibility. Provide hex equivalents below for design reference.",
      "light": {
        "--background": "36 33% 96%",
        "--foreground": "24 18% 12%",

        "--card": "36 33% 98%",
        "--card-foreground": "24 18% 12%",

        "--popover": "36 33% 98%",
        "--popover-foreground": "24 18% 12%",

        "--primary": "18 62% 28%",
        "--primary-foreground": "36 33% 98%",

        "--secondary": "34 28% 92%",
        "--secondary-foreground": "24 18% 14%",

        "--muted": "34 22% 90%",
        "--muted-foreground": "24 10% 38%",

        "--accent": "38 92% 55%",
        "--accent-foreground": "24 18% 12%",

        "--destructive": "0 72% 52%",
        "--destructive-foreground": "36 33% 98%",

        "--border": "30 18% 84%",
        "--input": "30 18% 84%",
        "--ring": "38 92% 55%",

        "--radius": "0.75rem",

        "--chart-1": "18 62% 28%",
        "--chart-2": "38 92% 55%",
        "--chart-3": "164 38% 34%",
        "--chart-4": "210 34% 42%",
        "--chart-5": "0 72% 52%"
      },
      "dark": {
        "--background": "24 18% 8%",
        "--foreground": "36 33% 96%",

        "--card": "24 18% 10%",
        "--card-foreground": "36 33% 96%",

        "--popover": "24 18% 10%",
        "--popover-foreground": "36 33% 96%",

        "--primary": "38 92% 55%",
        "--primary-foreground": "24 18% 10%",

        "--secondary": "24 14% 16%",
        "--secondary-foreground": "36 33% 96%",

        "--muted": "24 14% 16%",
        "--muted-foreground": "34 12% 70%",

        "--accent": "18 62% 38%",
        "--accent-foreground": "36 33% 96%",

        "--destructive": "0 62% 42%",
        "--destructive-foreground": "36 33% 96%",

        "--border": "24 12% 22%",
        "--input": "24 12% 22%",
        "--ring": "38 92% 55%",

        "--radius": "0.75rem",

        "--chart-1": "38 92% 55%",
        "--chart-2": "164 38% 44%",
        "--chart-3": "210 34% 52%",
        "--chart-4": "18 62% 38%",
        "--chart-5": "0 62% 42%"
      }
    },

    "hex_reference_palette": {
      "paper": {
        "parchment": "#F6F0E6",
        "card_ivory": "#FBF7F0",
        "border_sand": "#DCCFBE"
      },
      "ink": {
        "ink_black": "#1F1A14",
        "ink_soft": "#2B241D",
        "muted_ink": "#6B5E52"
      },
      "punjabi_accents": {
        "maroon": "#6E1F1B",
        "saffron": "#F2B233",
        "bottle_green": "#2F6B57",
        "indigo": "#3E5C76"
      },
      "states": {
        "success": "#2F6B57",
        "warning": "#F2B233",
        "danger": "#D64545",
        "info": "#3E5C76"
      }
    },

    "gradients_and_texture": {
      "gradient_restriction_rule": "Follow the GRADIENT RESTRICTION RULE appended at the end of this document. Use gradients only as section backgrounds / decorative overlays; never on text-heavy cards.",
      "allowed_gradients": [
        {
          "name": "hero-parchment-warm",
          "css": "radial-gradient(1200px circle at 20% 10%, rgba(242,178,51,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(110,31,27,0.12), transparent 60%), linear-gradient(180deg, #FBF7F0 0%, #F6F0E6 100%)",
          "usage": "Dashboard hero strip / top header background only (<= 20% viewport height)."
        },
        {
          "name": "studio-night",
          "css": "radial-gradient(900px circle at 15% 15%, rgba(242,178,51,0.10), transparent 55%), linear-gradient(180deg, #17120E 0%, #1F1A14 100%)",
          "usage": "Dark mode top header background only."
        }
      ],
      "paper_grain_overlay": {
        "implementation": "Add a pseudo-element on body or main layout wrapper with a tiny repeating noise PNG/SVG OR CSS noise via multiple gradients. Keep opacity 0.04–0.07.",
        "css_example": ".app-shell{position:relative;} .app-shell:before{content:'';position:absolute;inset:0;pointer-events:none;background-image:url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"120\" height=\"120\"><filter id=\"n\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"2\" stitchTiles=\"stitch\"/></filter><rect width=\"120\" height=\"120\" filter=\"url(%23n)\" opacity=\"0.35\"/></svg>');opacity:.06;mix-blend-mode:multiply;} .dark .app-shell:before{opacity:.05;mix-blend-mode:screen;}",
        "note": "Do not apply to text containers directly; apply to the overall shell only."
      },
      "phulkari_motif_usage": {
        "rule": "Motif must never compete with content. Use as 1) thin top border, 2) section divider, 3) empty-state illustration frame, 4) subtle corner stamp.",
        "tailwind_example": "bg-[linear-gradient(90deg,rgba(242,178,51,.35)_0_12px,transparent_12px_24px)] bg-[length:24px_2px]",
        "where": [
          "Top of Dashboard hero",
          "Above tab content in Poem workspace",
          "Inside empty states"
        ]
      }
    },

    "spacing_and_layout": {
      "spacing_scale_px": {
        "2": 8,
        "3": 12,
        "4": 16,
        "5": 20,
        "6": 24,
        "8": 32,
        "10": 40,
        "12": 48,
        "16": 64
      },
      "grid": {
        "app_shell": "Mobile-first: single column. >=lg: 12-col grid with left rail.",
        "dashboard": "Cards grid: grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6",
        "poem_detail": ">=lg: 12-col; image panel col-span-5, editor col-span-7; keep sticky image panel."
      },
      "container": {
        "max_width": "max-w-7xl",
        "padding": "px-4 sm:px-6 lg:px-8",
        "vertical_rhythm": "Use py-6/py-8 sections; avoid cramped stacks."
      }
    },

    "elevation_and_radius": {
      "radius": {
        "card": "rounded-xl",
        "button": "rounded-lg",
        "chip": "rounded-full",
        "panel": "rounded-2xl (only for hero / major containers)"
      },
      "shadows": {
        "card": "shadow-[0_1px_0_rgba(31,26,20,0.06),0_10px_30px_rgba(31,26,20,0.06)]",
        "hover_lift": "hover:shadow-[0_1px_0_rgba(31,26,20,0.06),0_18px_40px_rgba(31,26,20,0.10)] hover:-translate-y-0.5",
        "dark_card": "dark:shadow-[0_1px_0_rgba(0,0,0,0.35),0_18px_40px_rgba(0,0,0,0.35)]"
      },
      "borders": {
        "default": "border border-border/70",
        "emphasis": "border border-border",
        "divider": "border-t border-border/60"
      }
    }
  },

  "typography": {
    "font_loading": {
      "google_fonts": [
        "Noto Serif Gurmukhi:400,500,600,700",
        "Noto Sans Devanagari:400,500,600,700",
        "Noto Naskh Arabic:400,500,600,700",
        "Fraunces:400,600,700",
        "Inter:400,500,600"
      ],
      "implementation_note": "Add <link> tags in public/index.html OR import in index.css. Prefer display=swap."
    },
    "font_stacks": {
      "ui_sans": "Inter, ui-sans-serif, system-ui",
      "display_serif_en": "Fraunces, ui-serif, Georgia",
      "gurmukhi": "'Noto Serif Gurmukhi', ui-serif",
      "devanagari": "'Noto Sans Devanagari', ui-sans-serif",
      "arabic": "'Noto Naskh Arabic', ui-serif"
    },
    "type_scale_tailwind": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight",
      "h2": "text-base md:text-lg font-medium text-muted-foreground",
      "section_title": "text-xl sm:text-2xl font-semibold",
      "card_title": "text-base font-semibold",
      "body": "text-sm sm:text-base leading-relaxed",
      "caption": "text-xs text-muted-foreground"
    },
    "script_rules": {
      "gurmukhi_display": "Use Noto Serif Gurmukhi for poem titles, locked transcription, and hero wordmark (ਧੁਨੀ). Increase line-height (leading-relaxed/leading-8) to respect script forms.",
      "urdu_shahmukhi_pashto": "Use Noto Naskh Arabic; set dir='rtl' and text-right for those fields.",
      "hindi": "Use Noto Sans Devanagari for Hindi translation blocks.",
      "english": "Use Fraunces for major headings; Inter for UI labels and body."
    }
  },

  "components": {
    "component_path": {
      "shadcn_primary": "/app/frontend/src/components/ui/",
      "use_components": [
        "button.jsx",
        "card.jsx",
        "badge.jsx",
        "tabs.jsx",
        "dialog.jsx",
        "sheet.jsx",
        "drawer.jsx (mobile nav)",
        "select.jsx",
        "slider.jsx",
        "textarea.jsx",
        "input.jsx",
        "table.jsx",
        "scroll-area.jsx",
        "separator.jsx",
        "tooltip.jsx",
        "popover.jsx",
        "calendar.jsx (if scheduling is added later)",
        "sonner.jsx (toasts)"
      ]
    },

    "buttons": {
      "style": "Professional / Literary (rounded-lg, subtle elevation).",
      "variants": {
        "primary": {
          "usage": "Main actions: Upload, Lock text, Generate audio/video, Export",
          "tailwind": "bg-primary text-primary-foreground shadow-sm hover:bg-primary/92 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "data_testid_examples": [
            "upload-poem-primary-button",
            "lock-transcription-button",
            "generate-audio-button",
            "generate-video-button",
            "export-zip-button"
          ]
        },
        "secondary": {
          "usage": "Less critical: Re-run OCR, Save draft",
          "tailwind": "bg-secondary text-secondary-foreground hover:bg-secondary/80 active:scale-[0.98]"
        },
        "ghost": {
          "usage": "Inline actions: Copy captions, Open settings",
          "tailwind": "hover:bg-accent/20 hover:text-foreground"
        },
        "destructive": {
          "usage": "Delete poem, discard take",
          "tailwind": "bg-destructive text-destructive-foreground hover:bg-destructive/92"
        }
      },
      "no_transition_all": "Never use transition-all. Use transition-colors for color changes and transition-shadow for elevation. For press: active:scale-[0.98] without transition on transform."
    },

    "badges_and_status_chips": {
      "base": "Use <Badge> with rounded-full px-2.5 py-1 text-xs font-medium",
      "statuses": [
        {
          "status": "Draft",
          "classes": "bg-muted text-muted-foreground border border-border/60"
        },
        {
          "status": "OCR",
          "classes": "bg-[rgba(62,92,118,0.14)] text-[rgb(62,92,118)] border border-[rgba(62,92,118,0.25)]"
        },
        {
          "status": "Locked",
          "classes": "bg-[rgba(110,31,27,0.12)] text-[rgb(110,31,27)] border border-[rgba(110,31,27,0.22)]"
        },
        {
          "status": "Translated",
          "classes": "bg-[rgba(47,107,87,0.14)] text-[rgb(47,107,87)] border border-[rgba(47,107,87,0.25)]"
        },
        {
          "status": "Audio",
          "classes": "bg-[rgba(242,178,51,0.18)] text-[rgb(120,74,0)] border border-[rgba(242,178,51,0.30)]"
        },
        {
          "status": "Video",
          "classes": "bg-[rgba(242,178,51,0.18)] text-[rgb(120,74,0)] border border-[rgba(242,178,51,0.30)]"
        },
        {
          "status": "Exported",
          "classes": "bg-[rgba(31,26,20,0.08)] text-[rgb(31,26,20)] border border-[rgba(31,26,20,0.18)]"
        }
      ]
    },

    "cards": {
      "poem_card": {
        "layout": "Thumbnail (poem photo) top, title + status + quick actions bottom.",
        "classes": "rounded-xl border border-border/70 bg-card shadow-[0_1px_0_rgba(31,26,20,0.06),0_10px_30px_rgba(31,26,20,0.06)] overflow-hidden",
        "hover": "transition-shadow hover:shadow-[0_1px_0_rgba(31,26,20,0.06),0_18px_40px_rgba(31,26,20,0.10)]",
        "testids": {
          "card": "poem-card",
          "open": "poem-card-open-button",
          "quick_export": "poem-card-quick-export-button"
        }
      },
      "language_card": {
        "layout": "Header: language label + edit toggle; Body: translation textarea; Footer: meaning textarea.",
        "classes": "rounded-xl border border-border/70 bg-card"
      }
    },

    "forms": {
      "inputs": {
        "classes": "bg-card focus-visible:ring-2 focus-visible:ring-ring",
        "testid_rule": "Every input/textarea/select must have data-testid."
      },
      "rtl_fields": {
        "rule": "Urdu/Shahmukhi/Pashto fields: dir='rtl' className='text-right font-[var(--font-arabic)]'"
      }
    },

    "tabs_workflow": {
      "component": "tabs.jsx",
      "pattern": "Sticky tab bar under page header; show step completion dots + cost per step.",
      "classes": {
        "tabs_list": "sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b border-border/60",
        "tab_trigger": "data-[state=active]:bg-card data-[state=active]:shadow-sm"
      },
      "testids": {
        "tabs": "poem-workflow-tabs",
        "tab_transcribe": "poem-workflow-tab-transcribe",
        "tab_translate": "poem-workflow-tab-translate",
        "tab_audio": "poem-workflow-tab-audio",
        "tab_video": "poem-workflow-tab-video",
        "tab_export": "poem-workflow-tab-export"
      }
    },

    "audio_player_waveform_vibe": {
      "approach": "Use a faux waveform visualization (CSS bars) synced to audio currentTime OR integrate wavesurfer.js for real waveform.",
      "recommended_library": {
        "name": "wavesurfer.js",
        "install": "npm i wavesurfer.js",
        "usage_note": "Create a WaveSurfer instance in a useEffect; render into a div. Provide fallback to simple progress bar if waveform fails."
      },
      "fallback_component": "progress.jsx + play/pause button",
      "testids": {
        "player": "audio-player",
        "play": "audio-player-play-button",
        "pause": "audio-player-pause-button",
        "voice_select": "audio-voice-select",
        "pace_slider": "audio-pace-slider",
        "take_item": "audio-take-item"
      }
    },

    "video_preview": {
      "component": "aspect-ratio.jsx",
      "pattern": "Show 9:16 and 16:9 previews as selectable cards; selected state uses ring-ring.",
      "testids": {
        "ratio_916": "video-ratio-9-16-option",
        "ratio_169": "video-ratio-16-9-option",
        "theme_picker": "video-theme-picker",
        "generate": "video-generate-button",
        "preview": "video-preview-player"
      }
    },

    "tables_and_filters": {
      "components": ["table.jsx", "select.jsx", "input.jsx", "badge.jsx"],
      "pattern": "Search input left, status filter select right; results table below with sticky header.",
      "testids": {
        "search": "poem-library-search-input",
        "status_filter": "poem-library-status-filter",
        "language_filter": "poem-library-language-filter",
        "table": "poem-library-table"
      }
    },

    "toasts": {
      "library": "sonner",
      "component": "/app/frontend/src/components/ui/sonner.jsx",
      "patterns": [
        "OCR started / completed",
        "Translation saved",
        "Audio generated",
        "Video generated",
        "Export ready",
        "Budget warning"
      ]
    }
  },

  "page_layouts": {
    "app_shell": {
      "navigation": {
        "desktop": "Left rail (Sheet/Drawer on mobile). Sections: Dashboard, Library, Cost & Insights, Settings.",
        "mobile": "Use drawer.jsx for nav; keep primary CTA (Upload) as a fixed bottom bar button.",
        "testids": {
          "nav": "app-side-nav",
          "nav-dashboard": "nav-dashboard-link",
          "nav-library": "nav-library-link",
          "nav-cost": "nav-cost-link",
          "nav-settings": "nav-settings-link",
          "mobile-nav-open": "mobile-nav-open-button"
        }
      },
      "header": {
        "left": "Wordmark: ਧੁਨੀ (Noto Serif Gurmukhi) + Dhvani (Fraunces) small.",
        "right": "Budget pill + Upload CTA + user/settings.",
        "background": "Use hero-parchment-warm gradient strip (<=20% viewport)."
      }
    },

    "dashboard": {
      "hero_strip": {
        "content": "Greeting + ‘Upload new poem’ CTA + quick stats (Poems remaining, This month spend, Exports ready).",
        "layout": "Two-column on lg: left text, right KPI cards.",
        "testids": {
          "upload": "dashboard-upload-cta",
          "kpi-remaining": "dashboard-kpi-poems-remaining",
          "kpi-spend": "dashboard-kpi-monthly-spend",
          "kpi-export": "dashboard-kpi-exports-ready"
        }
      },
      "poem_grid": {
        "layout": "Grid of poem cards with thumbnail + status chip + last updated + quick actions.",
        "empty_state": "Show a paper card with subtle phulkari divider and a single CTA."
      }
    },

    "upload_page": {
      "dropzone": {
        "component": "card.jsx + button.jsx",
        "interaction": "Drag-over state: ring-2 ring-ring + bg-accent/10.",
        "testids": {
          "dropzone": "upload-dropzone",
          "file_input": "upload-file-input",
          "title_input": "upload-title-input",
          "save_draft": "upload-save-draft-button"
        }
      },
      "preview": {
        "rule": "Always show the original image prominently; it is ‘sacred’. Use aspect-ratio and allow zoom.",
        "testids": {
          "image_preview": "upload-image-preview"
        }
      }
    },

    "poem_detail_workspace": {
      "header": {
        "left": "Poem title (Gurmukhi if available) + status chip",
        "right": "Cost-to-date pill + Export shortcut",
        "testids": {
          "status": "poem-status-chip",
          "cost": "poem-cost-to-date"
        }
      },
      "tab_1_transcribe": {
        "layout": ">=lg split: left image viewer (sticky), right editor.",
        "image_viewer": {
          "features": "Zoom controls, rotate, brightness/contrast slider (optional later).",
          "testids": {
            "image": "transcribe-poem-image",
            "zoom_in": "transcribe-zoom-in",
            "zoom_out": "transcribe-zoom-out",
            "rotate": "transcribe-rotate"
          }
        },
        "editor": {
          "component": "textarea.jsx",
          "font": "Noto Serif Gurmukhi",
          "states": "Unlocked: editable; Locked: read-only with subtle parchment highlight.",
          "actions": {
            "rerun_ocr": "transcribe-rerun-ocr-button",
            "lock": "transcribe-lock-button",
            "unlock": "transcribe-unlock-button"
          }
        }
      },
      "tab_2_translate": {
        "layout": "Stacked language cards; on xl use 2-column grid.",
        "language_order": ["Hindi", "English", "Urdu", "Shahmukhi", "Pashto"],
        "testids": {
          "generate": "translate-generate-button",
          "card": "translate-language-card",
          "save": "translate-save-button"
        }
      },
      "tab_3_audio": {
        "layout": "Voice picker grid + pace slider + generate button + takes list + player.",
        "voice_picker": {
          "component": "radio-group.jsx or select.jsx",
          "pattern": "Cards with avatar initials; show dialect tag.",
          "testids": {
            "voice_card": "audio-voice-card"
          }
        }
      },
      "tab_4_video": {
        "layout": "Theme picker + ratio picker + generate + preview.",
        "themes": ["Paper", "Sunset", "Sufi", "Festival"],
        "thumbnail_rule": "9:16 preview must show Gurmukhi title large, 2-line excerpt, and subtle motif border; avoid clutter.",
        "testids": {
          "theme_card": "video-theme-card"
        }
      },
      "tab_5_export": {
        "layout": "Bundle checklist + download zip + caption copy blocks.",
        "testids": {
          "download": "export-download-zip-button",
          "copy_captions": "export-copy-captions-button",
          "bundle_list": "export-bundle-list"
        }
      }
    },

    "cost_and_insights": {
      "charts": {
        "library": "recharts",
        "install": "npm i recharts",
        "charts_to_use": [
          "Stacked bar: spend by step",
          "Line: spend over time",
          "Donut: poems by status"
        ],
        "token_usage": "Use chart tokens --chart-1..5; keep backgrounds solid (no gradients).",
        "testids": {
          "monthly_spend": "cost-monthly-spend",
          "budget_guard": "cost-budget-guardrail",
          "chart_spend": "cost-chart-spend-by-step",
          "chart_status": "cost-chart-poems-by-status"
        }
      }
    },

    "settings": {
      "sections": [
        "API keys (Sarvam) status indicator",
        "Default voice",
        "Default video theme",
        "Export defaults"
      ],
      "testids": {
        "sarvam_key": "settings-sarvam-key-input",
        "save": "settings-save-button"
      }
    }
  },

  "motion_and_microinteractions": {
    "library": {
      "recommended": "framer-motion",
      "install": "npm i framer-motion",
      "usage": "Use for page transitions, card entrance, tab content crossfade. Respect prefers-reduced-motion."
    },
    "principles": [
      "Cards lift on hover (shadow only) and tiny translate-y without transition-all.",
      "Tab changes: 120–180ms fade + slight y shift.",
      "Primary CTA: active scale 0.98.",
      "Progress states: skeletons for OCR/translation/audio/video generation.",
      "Budget warnings: subtle shake on the budget pill (reduced motion safe)."
    ],
    "durations": {
      "fast": "120ms",
      "base": "180ms",
      "slow": "260ms"
    }
  },

  "accessibility": {
    "contrast": "All text must meet WCAG AA. Use ink_black on parchment; avoid saffron text on parchment for body copy (use saffron as background/accent only).",
    "focus": "Always visible focus ring: focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    "reduced_motion": "Wrap motion in prefers-reduced-motion checks; provide non-animated fallbacks.",
    "rtl": "Urdu/Shahmukhi/Pashto must be RTL with correct alignment and cursor behavior.",
    "hit_targets": "Minimum 44px touch targets for mobile controls (play, generate, export)."
  },

  "image_urls": {
    "paper_textures": [
      {
        "url": "https://images.unsplash.com/photo-1629968417850-3505f5180761?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwxfHxoYW5kd3JpdHRlbiUyMHBvZW0lMjBub3RlYm9vayUyMHBhcGVyJTIwdGV4dHVyZSUyMGNsb3NlJTIwdXB8ZW58MHx8fG9yYW5nZXwxNzgxMTAxMTMyfDA&ixlib=rb-4.1.0&q=85",
        "category": "background",
        "description": "Light paper texture for subtle overlay (use very low opacity)."
      }
    ],
    "textile_motif_refs": [
      {
        "url": "https://images.unsplash.com/photo-1595948090673-dc6a9ffd1f16?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHwyfHxpbmRpYW4lMjB0ZXh0aWxlJTIwZW1icm9pZGVyeSUyMGdlb21ldHJpYyUyMHBhdHRlcm4lMjBjbG9zZSUyMHVwfGVufDB8fHx5ZWxsb3d8MTc4MTEwMTEzOXww&ixlib=rb-4.1.0&q=85",
        "category": "motif-reference",
        "description": "Geometric textile pattern reference; abstract into thin dividers/borders (do not use as full background)."
      },
      {
        "url": "https://images.unsplash.com/photo-1563992755483-f7417c930787?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB0ZXh0aWxlJTIwZW1icm9pZGVyeSUyMGdlb21ldHJpYyUyMHBhdHRlcm4lMjBjbG9zZSUyMHVwfGVufDB8fHx5ZWxsb3d8MTc4MTEwMTEzOXww&ixlib=rb-4.1.0&q=85",
        "category": "motif-reference",
        "description": "Muted embroidery-like texture reference for empty-state illustration framing."
      }
    ]
  },

  "implementation_notes_for_main_agent": {
    "instructions_to_main_agent": [
      "Replace CRA starter App.css styles; do not keep centered App-header demo styles.",
      "Update /app/frontend/src/index.css :root and .dark tokens to the Punjabi parchment palette above.",
      "Add font imports (Google Fonts) and apply font stacks via Tailwind (extend theme) or CSS variables on body and headings.",
      "Ensure every interactive element and key info element includes data-testid in kebab-case.",
      "Use shadcn components from /src/components/ui (no raw HTML dropdowns/toasts).",
      "Keep gradients limited to header/hero strips (<=20% viewport). Cards remain solid.",
      "Add subtle paper grain overlay on the app shell only (opacity <= 0.07).",
      "For Urdu/Shahmukhi/Pashto fields: set dir='rtl' and use Noto Naskh Arabic.",
      "Consider wavesurfer.js for waveform; fallback to Progress component if needed.",
      "Use recharts for Cost & Insights; map series colors to --chart-1..5 tokens."
    ]
  },

  "appendix_general_ui_ux_design_guidelines": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
