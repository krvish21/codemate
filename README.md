# CodeMate - AI Code Review Buddy

<p align="center">
  <img src="media/icon.svg" alt="CodeMate Logo" width="128" height="128">
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=codemate.codemate">
    <img src="https://img.shields.io/VS Code Marketplace/v/codemate.codemate?style=flat&color=7c3aed" alt="Version">
  </a>
  <a href="https://marketplace.visualstudio.com/items?itemName=codemate.codemate">
    <img src="https://img.shields.io/VS Code Marketplace/d/codemate.codemate?style=flat&color=7c3aed" alt="Downloads">
  </a>
  <a href="https://marketplace.visualstudio.com/items?itemName=codemate.codemate">
    <img src="https://img.shields.io/VS Code Marketplace/rating/codemate.codemate?style=flat&color=7c3aed" alt="Rating">
  </a>
</p>

---

## Overview

CodeMate is an AI-powered code review assistant that analyzes your code and provides improvement suggestions from multiple perspectives. It uses Google's Gemini AI to understand your code and offer actionable recommendations.

## Features

### 🤖 AI-Powered Analysis
- Automatically analyzes code when you save a file
- Uses Gemini AI for intelligent code review
- Provides up to 3 actionable suggestions per analysis

### 🎭 Multiple Perspectives
Switch between different analysis viewpoints:
- **Pragmatic** - Real-world maintainability and readability
- **Performance** - Optimization and efficiency improvements
- **Maintainability** - Code structure and separation of concerns
- **Security** - Vulnerability detection and input validation
- **Product** - User experience and error handling

### ⌨️ Keyboard Shortcuts
- `Shift+Alt+B` (Windows/Linux) / `Cmd+Shift+B` (macOS) - Open CodeMate in the configured location

### 📋 Commands
- `CodeMate: Show View` - Reveal CodeMate in the configured location
- `CodeMate: Switch Perspective` - Cycle through different viewpoints
- `CodeMate: Analyze Current File` - Manually trigger analysis

## Installation

1. Open VS Code
2. Go to Extensions (`Ctrl+Shift+X`)
3. Search for "CodeMate"
4. Click Install

## Configuration

CodeMate provides several settings you can customize:

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `codemate.apiKey` | string | - | Gemini API key (or use `GEMINI_API_KEY` env var) |
| `codemate.model` | string | `gemini-2.5-flash` | Gemini model used for analysis |
| `codemate.autoAnalyze` | boolean | `true` | Automatically analyze on file save |
| `codemate.defaultPersonality` | string | `pragmatic` | Default analysis perspective |
| `codemate.debounceDelay` | number | `500` | Delay in ms for save events |
| `codemate.viewLocation` | string | `sidebar` | Render CodeMate in the sidebar or in a separate editor panel |

### Getting a Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Set it via:
   - Environment variable: `GEMINI_API_KEY=your-key` or `GOOGLE_API_KEY=your-key`
   - Or in VS Code settings: `codemate.apiKey`

## Usage

### Automatic Analysis
Simply save a file (`Ctrl+S`) and CodeMate will analyze it automatically. The suggestions will appear in the configured CodeMate view.

### Manual Analysis
1. Open a file you want to analyze
2. Press `Shift+Alt+B` or run `CodeMate: Analyze Current File` from Command Palette
3. If `codemate.viewLocation` is set to `sidebar`, open CodeMate from the Activity Bar. If it is set to `panel`, CodeMate opens beside the editor.

### Switching Perspectives
Click the status bar item or use `CodeMate: Switch Perspective` to cycle through different viewpoints.

### Applying Suggestions
- Click on line numbers (e.g., `L25`) to jump to that location
- Check the checkbox to mark tasks as done

## Requirements

- VS Code 1.116.0 or later
- A Gemini API key (free tier available)

## Extension Settings

This extension contributes the following settings:

- `codemate.apiKey` - Set your Gemini API key
- `codemate.model` - Choose the Gemini model used for analysis
- `codemate.autoAnalyze` - Enable/disable auto-analysis on save
- `codemate.defaultPersonality` - Set the default perspective
- `codemate.debounceDelay` - Configure save event debounce delay
- `codemate.viewLocation` - Choose between sidebar and editor panel UI

## Known Issues

- API key not set - Make sure to configure your Gemini API key
- Analysis fails on large files - Code is truncated to 2000 characters

## Release Notes

### 0.1.0
- Initial release
- AI-powered code analysis with Gemini
- Multiple perspective modes
- Modern UI with dark theme
- Keyboard shortcuts and commands
- Configurable settings

---

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## License

MIT

---

**Enjoy using CodeMate! 🚀**
