"""Portable paths. A selected Auday profile may override the default library."""
import os
from pathlib import Path
LIBRARY=Path(os.environ.get('AUDAY_LIBRARY',str(Path.home()/'Auday/default/library'))).expanduser().resolve()
roots=[Path(os.environ.get('CODEX_HOME',str(Path.home()/'.codex')))/'skills',Path.home()/'.agents/skills',Path.home()/'.claude/skills']
candidates=[r/n/'scripts/bootstrap.sh' for r in roots for n in ('auday-skill','auday')]
BOOT=Path(os.environ['AUDAY_BOOTSTRAP']).expanduser() if os.environ.get('AUDAY_BOOTSTRAP') else next((p for p in candidates if p.exists()),candidates[0])
