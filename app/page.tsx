'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Loader2,
  FileText,
  Settings,
  Plus,
  Download,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Menu,
  X
} from 'lucide-react'

// Theme variables - Heritage Premium
const THEME_VARS = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--popover': '35 29% 90%',
  '--popover-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 18%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '35 29% 98%',
  '--border': '27 61% 26%',
  '--input': '35 15% 75%',
  '--ring': '27 61% 26%',
  '--radius': '0.5rem',
  '--sidebar-background': '35 25% 90%',
  '--sidebar-foreground': '30 22% 14%',
  '--sidebar-primary': '27 61% 26%',
  '--sidebar-border': '35 20% 85%',
} as React.CSSProperties

// Agent IDs
const ORCHESTRATOR_AGENT_ID = '698c5aa1ba1a602a8551eb37'
const REQUIREMENTS_AGENT_ID = '698c5a273b7504a827880fcc'
const GITHUB_AGENT_ID = '698c5a3f35ad5c43c55a36bb'
const STANDARDS_AGENT_ID = '698c5a5a6b632a1e29d76729'
const PROPOSAL_WRITER_AGENT_ID = '698c5a822d18729588e6e548'

// TypeScript Interfaces
interface OrchestratorResponse {
  status: string
  result: {
    summary: string
    data: {
      requirements_summary: string
      research_summary: string
      standards_summary: string
      final_proposal: string
      sub_agent_outputs: {
        'Requirements Agent': { output: string }
        'GitHub Research Agent': { output: string }
        'Standards Evaluator Agent': { output: string }
        'Proposal Writer Agent': { output: string }
      }
    }
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface RequirementsResponse {
  status: string
  result: {
    summary: string
    data: {
      technical_requirements: string[]
      business_objectives: string[]
      constraints: string[]
      stakeholders: string[]
    }
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface GitHubRepository {
  name: string
  url: string
  stars: number
  description: string
}

interface GitHubResponse {
  status: string
  result: {
    summary: string
    data: {
      repositories_found: GitHubRepository[]
      architectural_patterns: string[]
      technology_recommendations: string[]
      best_practices: string[]
    }
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface StandardsResponse {
  status: string
  result: {
    summary: string
    data: {
      compliance_level: string
      gaps_identified: string[]
      risk_assessment: string[]
      recommendations: string[]
    }
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface ProposalWriterResponse {
  status: string
  result: {
    summary: string
    data: {
      executive_summary: string
      architecture_recommendations: string[]
      implementation_roadmap: string[]
      risk_assessment: string[]
      estimated_timeline: string
      estimated_budget: string
    }
  }
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface SavedProposal {
  id: string
  projectName: string
  client: string
  status: 'draft' | 'completed' | 'sent'
  lastModified: string
  data?: OrchestratorResponse
}

// Markdown renderer
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-serif font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-serif font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-serif font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// Sample data
const SAMPLE_PROPOSALS: SavedProposal[] = [
  {
    id: '1',
    projectName: 'Cloud CRM Platform',
    client: 'Acme Corporation',
    status: 'completed',
    lastModified: '2026-02-10'
  },
  {
    id: '2',
    projectName: 'E-commerce Modernization',
    client: 'TechRetail Inc',
    status: 'draft',
    lastModified: '2026-02-09'
  },
  {
    id: '3',
    projectName: 'API Gateway Implementation',
    client: 'FinServe Ltd',
    status: 'sent',
    lastModified: '2026-02-08'
  }
]

export default function Home() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'generator' | 'document'>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [useSampleData, setUseSampleData] = useState(false)

  // Generator state
  const [notionUrl, setNotionUrl] = useState('')
  const [githubKeywords, setGithubKeywords] = useState('')
  const [selectedStandards, setSelectedStandards] = useState<string[]>([])
  const [generating, setGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState('')
  const [error, setError] = useState('')

  // Proposal data
  const [proposalData, setProposalData] = useState<OrchestratorResponse | null>(null)
  const [savedProposals, setSavedProposals] = useState<SavedProposal[]>([])

  // Load sample data
  useEffect(() => {
    if (useSampleData) {
      setSavedProposals(SAMPLE_PROPOSALS)
      setNotionUrl('https://notion.so/workspace/project-requirements')
      setGithubKeywords('fastapi oauth crm')
      setSelectedStandards(['AWS Well-Architected', 'OWASP', '12-Factor'])
    } else {
      setSavedProposals([])
      setNotionUrl('')
      setGithubKeywords('')
      setSelectedStandards([])
    }
  }, [useSampleData])

  const standards = [
    'AWS Well-Architected',
    'TOGAF',
    'OWASP',
    '12-Factor'
  ]

  const toggleStandard = (standard: string) => {
    if (selectedStandards.includes(standard)) {
      setSelectedStandards(selectedStandards.filter(s => s !== standard))
    } else {
      setSelectedStandards([...selectedStandards, standard])
    }
  }

  const generateProposal = async () => {
    setGenerating(true)
    setError('')
    setGenerationProgress('Initializing proposal generation...')

    try {
      const message = `Generate a technical proposal using the following inputs:
- Notion workspace: ${notionUrl || 'No specific Notion source provided'}
- GitHub research keywords: ${githubKeywords || 'No specific keywords'}
- Architecture standards to evaluate: ${selectedStandards.join(', ') || 'None selected'}

Please coordinate all sub-agents to gather requirements, research solutions, evaluate standards, and generate a comprehensive technical proposal.`

      setGenerationProgress('Gathering requirements from Notion...')
      await new Promise(resolve => setTimeout(resolve, 1000))

      setGenerationProgress('Researching GitHub solutions...')
      await new Promise(resolve => setTimeout(resolve, 1000))

      setGenerationProgress('Evaluating architecture standards...')
      await new Promise(resolve => setTimeout(resolve, 1000))

      setGenerationProgress('Writing proposal document...')

      const result = await callAIAgent(message, ORCHESTRATOR_AGENT_ID)

      if (result.success && result.response?.result) {
        setProposalData(result.response as OrchestratorResponse)
        setCurrentView('document')
        setGenerationProgress('')
      } else {
        setError(result.error || 'Failed to generate proposal')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setGenerating(false)
    }
  }

  const saveProposal = () => {
    if (!proposalData) return

    const newProposal: SavedProposal = {
      id: Date.now().toString(),
      projectName: 'New Proposal',
      client: 'Client Name',
      status: 'draft',
      lastModified: new Date().toISOString().split('T')[0],
      data: proposalData
    }

    setSavedProposals([newProposal, ...savedProposals])
  }

  const exportPDF = () => {
    // Placeholder for PDF export
    console.log('Exporting proposal as PDF...')
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 overflow-hidden border-r border-border bg-card`}>
        <div className="p-6">
          <h1 className="text-xl font-serif font-bold text-foreground mb-8">Proposal Generator</h1>

          <nav className="space-y-2">
            <button
              onClick={() => setCurrentView('dashboard')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                currentView === 'dashboard'
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5" />
                <span className="font-sans">Dashboard</span>
              </div>
            </button>

            <button
              onClick={() => setCurrentView('generator')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                currentView === 'generator'
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                <Plus className="h-5 w-5" />
                <span className="font-sans">New Proposal</span>
              </div>
            </button>

            <button
              className="w-full text-left px-4 py-2 rounded-lg hover:bg-secondary text-foreground transition-colors"
            >
              <div className="flex items-center gap-3">
                <Settings className="h-5 w-5" />
                <span className="font-sans">Settings</span>
              </div>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-secondary rounded-lg transition-colors"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h2 className="text-lg font-serif font-semibold">
              {currentView === 'dashboard' && 'Dashboard'}
              {currentView === 'generator' && 'Generate Proposal'}
              {currentView === 'document' && 'Proposal Document'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Label htmlFor="sample-toggle" className="text-sm font-sans">Sample Data</Label>
            <button
              id="sample-toggle"
              onClick={() => setUseSampleData(!useSampleData)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                useSampleData ? 'bg-primary' : 'bg-input'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  useSampleData ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <ScrollArea className="flex-1">
          <div className="p-6">
            {/* Dashboard View */}
            {currentView === 'dashboard' && (
              <div className="space-y-6">
                {/* Quick Start */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Quick Start</CardTitle>
                    <CardDescription className="font-sans">Create a new technical proposal for your client</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => setCurrentView('generator')}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      New Proposal
                    </Button>
                  </CardContent>
                </Card>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="font-serif text-sm">Total Proposals</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-serif font-bold">{savedProposals.length}</p>
                    </CardContent>
                  </Card>

                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="font-serif text-sm">Completed</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-serif font-bold">
                        {savedProposals.filter(p => p.status === 'completed').length}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="font-serif text-sm">Avg. Time</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-serif font-bold">2.5h</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Proposals */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Recent Proposals</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {savedProposals.length === 0 ? (
                      <p className="text-sm text-muted-foreground font-sans">
                        No proposals yet. Enable sample data or create your first proposal to get started.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {savedProposals.map(proposal => (
                          <div
                            key={proposal.id}
                            className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-secondary transition-colors cursor-pointer"
                          >
                            <div className="flex-1">
                              <h3 className="font-serif font-semibold">{proposal.projectName}</h3>
                              <p className="text-sm text-muted-foreground font-sans">{proposal.client}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <Badge
                                variant={
                                  proposal.status === 'completed'
                                    ? 'default'
                                    : proposal.status === 'sent'
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {proposal.status}
                              </Badge>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground font-sans">
                                <Clock className="h-4 w-4" />
                                {proposal.lastModified}
                              </div>
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Generator View */}
            {currentView === 'generator' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Proposal Configuration</CardTitle>
                    <CardDescription className="font-sans">
                      Configure your proposal inputs and let our AI agents generate a comprehensive technical document
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Notion Source */}
                    <div className="space-y-2">
                      <Label htmlFor="notion-url" className="font-sans">Notion Workspace URL</Label>
                      <Input
                        id="notion-url"
                        value={notionUrl}
                        onChange={(e) => setNotionUrl(e.target.value)}
                        placeholder="https://notion.so/workspace/requirements"
                        className="border-border bg-background"
                      />
                      <p className="text-xs text-muted-foreground font-sans">
                        Provide the Notion page or workspace URL containing project requirements
                      </p>
                    </div>

                    {/* GitHub Keywords */}
                    <div className="space-y-2">
                      <Label htmlFor="github-keywords" className="font-sans">GitHub Research Keywords (Optional)</Label>
                      <Input
                        id="github-keywords"
                        value={githubKeywords}
                        onChange={(e) => setGithubKeywords(e.target.value)}
                        placeholder="e.g., fastapi oauth authentication"
                        className="border-border bg-background"
                      />
                      <p className="text-xs text-muted-foreground font-sans">
                        Keywords to search for relevant repositories and architectural patterns
                      </p>
                    </div>

                    {/* Architecture Standards */}
                    <div className="space-y-3">
                      <Label className="font-sans">Architecture Standards to Evaluate</Label>
                      <div className="grid grid-cols-2 gap-3">
                        {standards.map(standard => (
                          <button
                            key={standard}
                            onClick={() => toggleStandard(standard)}
                            className={`p-3 rounded-lg border transition-colors text-left ${
                              selectedStandards.includes(standard)
                                ? 'border-primary bg-primary/10'
                                : 'border-border hover:bg-secondary'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={`h-4 w-4 rounded border flex items-center justify-center ${
                                  selectedStandards.includes(standard)
                                    ? 'bg-primary border-primary'
                                    : 'border-border'
                                }`}
                              >
                                {selectedStandards.includes(standard) && (
                                  <CheckCircle className="h-3 w-3 text-primary-foreground" />
                                )}
                              </div>
                              <span className="text-sm font-sans">{standard}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <Separator className="bg-border" />

                    {/* Generate Button */}
                    <div className="space-y-4">
                      <Button
                        onClick={generateProposal}
                        disabled={generating}
                        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <FileText className="h-4 w-4 mr-2" />
                            Generate Proposal
                          </>
                        )}
                      </Button>

                      {/* Progress */}
                      {generating && generationProgress && (
                        <div className="p-4 rounded-lg bg-secondary border border-border">
                          <div className="flex items-center gap-3">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                            <p className="text-sm font-sans">{generationProgress}</p>
                          </div>
                        </div>
                      )}

                      {/* Error */}
                      {error && (
                        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-destructive font-sans">Error</p>
                              <p className="text-sm text-destructive/90 font-sans mt-1">{error}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Agent Status */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif text-sm">AI Agents</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        { name: 'Proposal Orchestrator', id: ORCHESTRATOR_AGENT_ID, purpose: 'Coordinates all sub-agents' },
                        { name: 'Requirements Agent', id: REQUIREMENTS_AGENT_ID, purpose: 'Fetches requirements from Notion' },
                        { name: 'GitHub Research Agent', id: GITHUB_AGENT_ID, purpose: 'Researches competitive solutions' },
                        { name: 'Standards Evaluator', id: STANDARDS_AGENT_ID, purpose: 'Evaluates architecture standards' },
                        { name: 'Proposal Writer', id: PROPOSAL_WRITER_AGENT_ID, purpose: 'Generates final proposal document' }
                      ].map(agent => (
                        <div key={agent.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                          <div className="flex-1">
                            <p className="text-sm font-semibold font-sans">{agent.name}</p>
                            <p className="text-xs text-muted-foreground font-sans">{agent.purpose}</p>
                          </div>
                          <div className="h-2 w-2 rounded-full bg-accent" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Document View */}
            {currentView === 'document' && proposalData && (
              <div className="max-w-5xl mx-auto space-y-6">
                {/* Document Actions */}
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-serif font-bold">Technical Proposal</h2>
                  <div className="flex items-center gap-3">
                    <Button
                      onClick={saveProposal}
                      variant="outline"
                      className="border-border hover:bg-secondary"
                    >
                      Save Draft
                    </Button>
                    <Button
                      onClick={exportPDF}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export PDF
                    </Button>
                  </div>
                </div>

                {/* Executive Summary */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {renderMarkdown(proposalData?.result?.summary ?? '')}
                    </div>
                  </CardContent>
                </Card>

                {/* Requirements Analysis */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Requirements Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {renderMarkdown(proposalData?.result?.data?.requirements_summary ?? '')}
                    </div>
                  </CardContent>
                </Card>

                {/* Competitive Landscape */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Competitive Landscape</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {renderMarkdown(proposalData?.result?.data?.research_summary ?? '')}
                    </div>
                  </CardContent>
                </Card>

                {/* Architecture Evaluation */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Architecture Evaluation</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {renderMarkdown(proposalData?.result?.data?.standards_summary ?? '')}
                    </div>
                  </CardContent>
                </Card>

                {/* Final Proposal */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-serif">Technical Proposal</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {renderMarkdown(proposalData?.result?.data?.final_proposal ?? '')}
                    </div>
                  </CardContent>
                </Card>

                {/* Sub-Agent Outputs */}
                {proposalData?.result?.data?.sub_agent_outputs && (
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Source References</CardTitle>
                      <CardDescription className="font-sans">Detailed outputs from each specialized agent</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {Object.entries(proposalData.result.data.sub_agent_outputs).map(([agentName, agentOutput]) => (
                        <div key={agentName} className="p-4 rounded-lg bg-secondary">
                          <h4 className="font-serif font-semibold mb-2">{agentName}</h4>
                          <p className="text-sm text-muted-foreground font-sans">
                            {agentOutput?.output ?? 'No output available'}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Metadata */}
                {proposalData?.metadata && (
                  <div className="text-xs text-muted-foreground font-sans text-center pb-6">
                    Generated by {proposalData.metadata.agent_name} on{' '}
                    {proposalData.metadata.timestamp ? new Date(proposalData.metadata.timestamp).toLocaleString() : 'Unknown date'}
                  </div>
                )}
              </div>
            )}

            {/* Empty State for Document */}
            {currentView === 'document' && !proposalData && (
              <div className="max-w-3xl mx-auto">
                <Card className="border-border">
                  <CardContent className="py-12 text-center">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-serif font-semibold text-lg mb-2">No Proposal Generated</h3>
                    <p className="text-sm text-muted-foreground font-sans mb-4">
                      Create a new proposal to view the document here
                    </p>
                    <Button
                      onClick={() => setCurrentView('generator')}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Generate Proposal
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
