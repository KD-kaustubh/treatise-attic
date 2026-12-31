import mysql.connector 
#PROGRAM FOR SQL CONNECTIVITY
con=mysql.connector.connect(host='localhost',user='root',password='********',database='bookstore')
if con.is_connected():
 print('Successfully Connected to MySQL database.')
else:
 print('Not connected to MySQL.')
 print('Try again.')
cur=con.cursor()
print('================WELCOME TO THE TREATISE ATTIC================')
print('')
print('')
print('Hello!')
print('================WELCOME TO THE TREATISE ATTIC================')
print('')
print('')
print('Hello!')
print('')
print('')
O=input('Press enter to begin the SURFING !')
print('')
print('{:<13}{:<13}'.format('','-'*49))
print('')
print('MENU')
print('----------')
print('1.SEARCH A BOOK AS CUSTOMER')
print('2.LOGIN AS OWNER')
ch=int(input(' Enter (1) to search as customer and (2) to login as owner : ')) 
if ch==1:
    print(' _ _  _ _ _ _ _ _ _ _ _ _SEARCH BY_ _ _ _ _ _ _ _ _ _ _')
    print()
    print('1.FICTIONAL BOOKS :)')
    print('2.NON-FICTION BOOKS :)')
    print('')
    ch2=int(input('Enter your choice(1-2):--'))
    if ch2==1:
        print('\n------------------WELCOME TO THE FICTIONAL WORLD------------------\n')
        print('')
        print('1.Genre Wise :)')
        print('2.Author Wise :)') 
        print('')
        choice=int(input('enter your choice:-- '))
        print('{:<13}{:<13}'.format('','-------------------------------'))
        print('')
        if choice==1:
             print('A.Action and Adventure')
             print('B.Alternate history')
             print('C.Anthology')
             print('D.Chick Lit')
             print('E.Children’s')
             print('F.Classic')
             print('G.Comic book')
             print('H.Coming-of-age')
             print('I.Crime')
             print('J.Drama')
             print('K.Fairytale')
             print('L.Fantasy')
             print('M.Graphic Novel')
             print('N.Historic Fiction')
             print('O.Horror')
             print('P.Mystery')
             print('Q.Love Story')
             print('R.Paranormal Romance')
             print('S.Picture Book')
             print('T.Poetry')
             print('U.Political Thriller')
             print('V.Science Fiction')
             print('W.Suspence')
             print('X.Thriller')
             print('Y.Western')
             print('Z.Young Adult')
             print('{:<13}{:<13}'.format('','-------------------------------'))
             print('')
             ch3=input('From which genre do you want to see the books? ')
             print('')
             flag = True
             if ch3.lower()=='Action And Adventure':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='alternate history':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='anthology':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='chick lit':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=="children's":
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='classic':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='comic book':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='coming-of-age':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='crime':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='drama':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='fairytale':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='fantasy':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='graphic novel':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='historic fiction':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='horror':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='mystery':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='love story':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='paranormal romance':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='picture book':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='poetry':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='political thriller':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='science fiction':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='suspense':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='thriller':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='western':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             elif ch3.lower()=='young adult':
                 cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
             else:
                 print('Invalid choice.')
                 print('Please choose from the give options.')
                 flag = False
             if flag: 
                columns = ['ISBNno','BookName','AuthorName','Genre','Price','Recommendation']
                result_set = [[i for i in l] for l in cur.fetchall()]
                spacing = [6,8,10,5,5,15]
                for i in range(1):
                    s=len(sorted([str(l[i]) for l in result_set], key=len)[-1])

                    if spacing[i]<s:
                        spacing[i]=s
                        a,b,c,d,e,f=spacing
                        line = '+'+'-'*a+'+'+'-'*b+'+'+'-'*c+'+'+'-'*d+'+'+'-'*e+'+'+'-'*f+'+'
                        print(line)
                        for i in range(1):
                            columns[i] =('{:<'+str(spacing[i])+'}').format(columns[i])

                            print('|'+'|'.join(columns)+'|')
                            print(line)
                        for record in result_set:
                            for i in range(1):
                                record[i] = ('{:<'+str(spacing[i])+'}').format(record[i])
                                print('|{}|{}|{}|{}|{}|{}|'.format(*record))
                                print(line)  
         
        elif choice==2:
             print('A.R.K Narayan')
             print('B.Mulk Raj Anand')
             print('C.Khushwant Singh')
             print('D.Ruskin Bond')
             print('E.Manohar Malgonkar')
             print('F.Nirad C. Chaudhuri')
             print('G.Arundati Roy')
             print('H.Arvind Roy')
             print('I.Kiran Desai')
             print('J.Vikram Seth')
             print('K.Amitav Ghosh')
             print('L.Jeet Thayil')
             print('M.Sashi Tharoor')
             print('N.B.B. Lal')
             print('O.R.C. Majumdur')
             print('P.Bipan chandra')
             print('Q.Ashok k. Banker')
             print('R.Vineet Bajpai')
             print('S.krishna Vdayasenkar')
             print('T.Preeti Shenoy')
             print('U.Ravindar Singh')
             print('V.Chetan Bhagat')
             print('W.Salil Desai')
             print('X.Ravi Subramaniam')
             print('')
             print('{:<13}{:<13}'.format('','--------------------------------'))
             ch3=input('The books of which author do you want to see? ')
             flag=True
             if ch3.lower()=='a.r.k narayan':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='mulk raj anand':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='khushwant singh':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='ruskin bond':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='manohar malgonkar':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='nirad c. Chaudhuri':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='arundati roy':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='arvind roy':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='kiran desai':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='vikram seth':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3)) 
             elif ch3.lower()=='amitav ghosh':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='jeet thayil':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='shashi tharoor':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='b.b. lal':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='r.c. majumdar':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='bipan chandra':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='ashok k. Banker':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='vineet Bajpai':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='krishna udaysankar':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='preeti shenoy':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='ravindar singh':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='chetan bhagat':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='salil desai':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             elif ch3.lower()=='ravi subramaniam':
                 cur.execute('SELECT * FROM bookstore WHERE AuthorName="{}"'.format(ch3))
             else:
                 print("Invalid choice.")
                 print('Please choose from the given options.')
                 flag=False     
             if flag: 
                columns = ['ISBNno','BookName','AuthorName','Genre','Price','Recommendation']
                result_set = [[i for i in l] for l in cur.fetchall()]
                spacing = [6,8,10,5,5,15]
                for i in range(1):
                    s=len(sorted([str(l[i]) for l in result_set], key=len)[-1])

                    if spacing[i]<s:
                        spacing[i]=s
                        a,b,c,d,e,f=spacing
                        line = '+'+'-'*a+'+'+'-'*b+'+'+'-'*c+'+'+'-'*d+'+'+'-'*e+'+'+'-'*f+'+'
                        print(line)
                        for i in range(1):
                            columns[i] =('{:<'+str(spacing[i])+'}').format(columns[i])

                            print('|'+'|'.join(columns)+'|')
                            print(line)
                        for record in result_set:
                            for i in range(1):
                                record[i] = ('{:<'+str(spacing[i])+'}').format(record[i])
                                print('|{}|{}|{}|{}|{}|{}|'.format(*record))
                                print(line)
    elif ch2==2:
        print('\n------------------WELCOME TO THE NON-FICTIONAL WORLD------------------\n')
        print('')
        print('A.Text-books')
        print('B.Guides')
        print('C.Encyclopaedia')
        print('D.Dictionary')
        print('E.Biography')
        print('F.Autobiography')
        print('G.Defence Related ')
        print('H.Health/Fitness')
        print('I.History')
        print('J.Humor')
        print('K.Math')
        print('L.Philosophy')
        print('M.Religion, Spiritual and New Age')
        print('N.Science')
        print('O.Sports And Leisure')
        print('')
        print('{:<13}{:<13}'.format('','--------------------------------'))
        print('')
        ch3=input('Enter your choice:')
        flag=True
        if ch3.lower()=='text-books':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='guides':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='encyclopaedia':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='dictionary':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='biography':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='autobiography':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='defence related':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='health/fitness':
            cur.execute('SELECT * FROM bookstore WHERE Genre"{}"'.format(ch3))
        elif ch3.lower()=='history':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='humor':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='math':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='philosophy':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='religion, spiritual and new age':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='science':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        elif ch3.lower()=='sports and leisure':
            cur.execute('SELECT * FROM bookstore WHERE Genre="{}"'.format(ch3))
        else:
            print('Invalid choice.')
            print('Please choose from the given options.')
            flag=False
        if flag: 
                columns = ['ISBNno','BookName','AuthorName','Genre','Price','Recommendation']
                result_set = [[i for i in l] for l in cur.fetchall()]
                spacing = [6,8,10,5,5,15]
                for i in range(1):
                    s=len(sorted([str(l[i]) for l in result_set], key=len)[-1])

                    if spacing[i]<s:
                        spacing[i]=s
                        a,b,c,d,e,f=spacing
                        line = '+'+'-'*a+'+'+'-'*b+'+'+'-'*c+'+'+'-'*d+'+'+'-'*e+'+'+'-'*f+'+'
                        print(line)
                        for i in range(1):
                            columns[i] =('{:<'+str(spacing[i])+'}').format(columns[i])

                            print('|'+'|'.join(columns)+'|')
                            print(line)
                        for record in result_set:
                            for i in range(1):
                                record[i] = ('{:<'+str(spacing[i])+'}').format(record[i])
                                print('|{}|{}|{}|{}|{}|{}|'.format(*record))
                                print(line)
elif ch==2:
    print('{:<13}{:<13}'.format('','---------------------------------'))
    print('')
    print('================WELCOME TO THE TREATISE ATTIC================')
    print('')
    pw=input('PLEASE ENTER YOUR PASSWORD TO LOGIN AS OWNER : ')
    if pw=='********':
        print('')
        print('')
        print('{:<13}{:<13}'.format('','---------------------------------'))
        print('================WELCOME TO THE TREATISE ATTIC================')
        print('')
        print('MENU')
        print('----')
        print('1.SALES')
        print('2.PURCHASE')
        print('')
        ch2=int(input('Enter (1) to open Sales and (2) to open Purchase : '))
        if ch2==1:
            print('')
            print('{:<13}{:<13}'.format('','--------------------------------'))
            print('')
            a=input('Press Enter to delete the details of books sold.')
            choose='Y'
            while(choose=='Y'):
                print('')
                bsold=int(input('Enter ISBN number of the book sold : '))
                print('')
                cur.execute('delete from bookstore where ISBNno="{}"'.format(bsold))
                con.commit()
                print('')
                print('book deleted successfully')
                print('successfully run.')
                choose=input('Do you want to continue? (Y/N):')
        elif ch2==2:
            print('')
            print('{:<13}{:<13}'.format('','--------------------------------'))
            print('')
            a=input('Press Enter to add the details of the books purchased.')
            choose='Y'
            while(choose=='Y'):
                print('{:<13}{:<13}'.format('','--------------------------------'))
                print('')
                ISBN=int(input('Enter ISBN Number : '))
                bname=input('Enter Book Name : ')
                author=input('Enter Author Name : ')
                genre=input('Enter Genre Name : ')
                price=int(input('Enter Price (in Rs.) : '))
                recom=input('Enter Recommendation (Bestseller/NULL) : ')
                add="INSERT INTO bookstore(ISBNno,BookName,AuthorName,Genre,Price,Recommendation)VALUES('{}','{}','{}','{}','{}','{}')".format(ISBN,bname,author,genre,price,recom)
                cur.execute(add)
                con.commit()
                print('')
                print('Book added successfully.')
                print('')
                choose=input('Do you want to continue? (Y/N) : ')
        else:
             print('Invalid choice.')
    else:
        print('Incorrect Password!')
        print('Please try again!')
else:
 print('')
 print('Choice Not Available.')
 print('Please Choose From One Of The Given Options Only.') 
