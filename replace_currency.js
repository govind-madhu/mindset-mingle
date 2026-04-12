const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const importStmt1 = 'import { CURRENCY_SYMBOL } from "@/lib/constants";';
const importStmt2 = 'import { CURRENCY_SYMBOL } from "../../../lib/constants";';

function traverse(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            traverse(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.jsx') || fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;

            // Simple search for ₹ or $ as literal strings
            // Skip the constants file itself
            if (fullPath.includes('constants.ts')) continue;
            
            // Replaces:
            // 1. ₹{...}  -> {CURRENCY_SYMBOL}{...}
            // 2. `₹${...}` -> `${CURRENCY_SYMBOL}${...}`
            // 3. (₹) -> ({CURRENCY_SYMBOL})
            // 4. ₹...  -> {CURRENCY_SYMBOL}...
            // 5. $25 -> {CURRENCY_SYMBOL}25
            
            // It's safer to just replace literal "₹" and "$<digits>" in these specific places.
            if (content.includes('₹') || /\$[0-9]/.test(content)) {
                // Add import if not present
                if (!content.includes('CURRENCY_SYMBOL')) {
                    // find a good place to put import (after last import or at top)
                    let lines = content.split('\n');
                    let lastImportIndex = -1;
                    for (let i = 0; i < lines.length; i++) {
                        if (lines[i].startsWith('import ')) {
                            lastImportIndex = i;
                        }
                    }
                    if (lastImportIndex !== -1) {
                        lines.splice(lastImportIndex + 1, 0, importStmt1);
                    } else {
                        lines.unshift(importStmt1);
                    }
                    content = lines.join('\n');
                }

                // Replace `₹${...}`
                content = content.replace(/`₹\$\{/g, "`${CURRENCY_SYMBOL}${");
                // Replace ₹{...} 
                content = content.replace(/₹\{/g, "{CURRENCY_SYMBOL}{");
                // Replace >₹...< 
                content = content.replace(/>₹([^<]*)</g, ">{CURRENCY_SYMBOL}$1<");
                
                // Replace (₹) 
                content = content.replace(/\(₹\)/g, "({CURRENCY_SYMBOL})");

                // Replace $ number in single quotes like '$25'
                content = content.replace(/'\$([0-9,]+)'/g, "`${CURRENCY_SYMBOL}$1`");
                
                // Replace $ number in JSX like >$25<
                content = content.replace(/>\$([0-9,]+)</g, ">{CURRENCY_SYMBOL}$1<");

                // Replace `₹${...}
                content = content.replace(/`₹/g, "`${CURRENCY_SYMBOL}");
                content = content.replace(/₹/g, "{CURRENCY_SYMBOL}"); // fallbacks if any missed

                fs.writeFileSync(fullPath, content, 'utf8');
                console.log('Updated: ' + fullPath);
            }
        }
    }
}

traverse(srcDir);
