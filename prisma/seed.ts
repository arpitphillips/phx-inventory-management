import { PrismaClient } from '@prisma/client'
import { parse } from 'csv-parse/sync'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function main() {
  const csvPath = path.join(process.cwd(), 'Complete_inventory_SN.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf8')
  
  // The first row might be "inventory_clean", skip it
  const lines = fileContent.split('\n')
  let startIndex = 0
  if (lines[0].includes('inventory_clean')) {
    startIndex = 1
  }
  
  const records = parse(lines.slice(startIndex).join('\n'), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  })

  console.log(`Parsing ${records.length} records...`)

  for (const record of records) {
    const itemCode = record['Item Code']
    if (!itemCode) continue // Skip empty rows or section headers

    const crewName = record['Crew'] || 'General' // Default to General if empty
    const kitName = record['Kit'] || 'Unassigned Kit'

    // Upsert Section (Crew)
    const section = await prisma.section.upsert({
      where: { name: crewName },
      update: {},
      create: { name: crewName },
    })

    // Upsert Kit
    const kit = await prisma.kit.upsert({
      where: { name: kitName },
      update: { sectionId: section.id },
      create: { name: kitName, sectionId: section.id },
    })

    // Upsert Item
    await prisma.item.upsert({
      where: { itemCode: itemCode },
      update: {},
      create: {
        itemCode,
        category: record['Item'],
        make: record['Make'],
        model: record['Model'],
        mount: record['Mount'],
        aperture: record['Aperture'],
        type: record['Type'],
        details: record['Details'],
        serialNumber: record['Serial Number'],
        purchaseDate: record['Purchase Date'],
        purchasePrice: record['Purchase Price'],
        vendor: record['Vendor'],
        warranty: record['Warranty'],
        photographer: record['Photographer'],
        crew: record['Crew'],
        location: record['Location'],
        status: record['Status'],
        verified: record['Verified'],
        notes: record['Notes'],
        kitId: kit.id
      }
    })
  }

  // Ensure all required sections exist
  const sections = ['PHX', 'MGX', 'Stylefix', 'General', 'Academia Fotografia']
  for (const s of sections) {
    await prisma.section.upsert({
      where: { name: s },
      update: {},
      create: { name: s },
    })
  }
  
  console.log('Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
