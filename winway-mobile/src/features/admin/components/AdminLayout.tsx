import React from 'react';
import {View, StyleSheet, ScrollView, ViewStyle, TouchableOpacity} from 'react-native';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {AdminSidebar} from './AdminSidebar';
import {useNavigation} from '@react-navigation/native';

type Props = {
  children: React.ReactNode;
  activeId?: string;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  scrollable?: boolean;
  contentContainerStyle?: ViewStyle;
  overlay?: React.ReactNode;
  showBack?: boolean;
};

export function AdminLayout({
  children,
  activeId,
  title,
  subtitle,
  actions,
  scrollable = true,
  contentContainerStyle,
  overlay,
  showBack,
  }: Props) {
  const nav = useNavigation<any>();

  const ContentWrapper = scrollable ? ScrollView : View;
  const wrapperProps = scrollable ? {
    contentContainerStyle: [styles.scrollContent, contentContainerStyle],
  } : {
    style: [styles.flexContent, contentContainerStyle],
  };

  return (
    <View style={styles.container}>
      <AdminSidebar activeId={activeId} />

       <View style={styles.content}>
         <Screen style={{padding: 0}}>
           {(title || actions || showBack) && (
             <View style={styles.header}>
               <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                 {showBack && (
                   <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
                     <Text style={{fontSize: 18}}>🔙</Text>
                   </TouchableOpacity>
                 )}
                 <View>
                   {title && <Text style={styles.pageTitle}>{title}</Text>}
                   {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                 </View>
               </View>
               {actions && <View style={styles.actions}>{actions}</View>}
             </View>
           )}

           <ContentWrapper {...wrapperProps}>
             {children}
           </ContentWrapper>

           {overlay}
        </Screen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
  },
  content: {
    flex: 1,
    height: '100%',
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 24,
    paddingBottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 5,
  },
  subtitle: {
    color: '#64748b',
    fontSize: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  backBtn: {
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    elevation: 2,
  },
  scrollContent: {
    padding: 24,
  },
  flexContent: {
    flex: 1,
    padding: 24,
  },
});
